/*
 * Saves JSearch answers so repeating a search costs no API credit, and limits how
 * many paid searches each user can make in a day.
 */
import JobSearchCache from "../models/JobSearchCache.js";
import SearchUsage from "../models/SearchUsage.js";
import ApiError from "../utils/ApiError.js";
import { env } from "../config/env.js";
import { citiesOf, mentionsCity } from "../utils/cities.js";

const HOUR = 60 * 60 * 1000;
const EMPTY_RESULT_HOURS = 24;
const UNCHARGED_EMPTY_PER_DAY = 3; // capped, because the provider still bills an empty search

const tidy = (value) => String(value || "").toLowerCase().replace(/\s+/g, " ").trim();

export function searchKey({ role, location, timeFilter, country }) {
  return [role, location, timeFilter, country || env.jsearchCountry].map(tidy).join("|");
}

const today = () => new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata" }).format(new Date());
const dailyLimit = (plan) => (plan === "pro" ? env.jobSearchesPerDayPro : env.jobSearchesPerDayFree);

/* Cache trouble must never break a search, so storage errors are only logged. */
async function quietly(action, fallback = null) {
  try {
    return await action();
  } catch (error) {
    console.warn("[job-cache]", error.message);
    return fallback;
  }
}

/* A saved search for a shorter period also answers a longer one. */
const WITHIN = {
  "last 7 days": ["last 7 days", "last 3 days", "last 24 hours"],
  "last 3 days": ["last 3 days", "last 24 hours"]
};

/*
 * Saved jobs for the same role in any of the cities asked for, even when they were
 * saved by a search that named the cities differently.
 */
async function savedForCities(query, maxAgeHours) {
  const [role, location, timeFilter, country] = searchKey(query).split("|");
  const wanted = citiesOf(location);
  if (!role || !wanted.length) return null;

  const escaped = role.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const now = Date.now();
  const rows = await quietly(
    () => JobSearchCache.find({ key: new RegExp(`^${escaped}\\|`), expiresAt: { $gt: new Date(now) }, "jobs.0": { $exists: true } }).sort({ fetchedAt: -1 }).limit(50).lean(),
    []
  );

  const jobs = [];
  const seen = new Set();
  const cities = new Set();
  let fetchedAt;
  for (const row of rows) {
    const [, savedLocation, savedTime, savedCountry] = row.key.split("|");
    if (savedCountry !== country || !(WITHIN[timeFilter] || [timeFilter]).includes(savedTime)) continue;
    if (maxAgeHours && now - row.fetchedAt.getTime() >= maxAgeHours * HOUR) continue;
    const saved = citiesOf(savedLocation);
    const shared = saved.filter((city) => wanted.includes(city));
    if (!shared.length) continue;
    // A search that also covered other cities gives only the jobs placed in the ones asked for.
    const onlyWanted = shared.length === saved.length;
    for (const job of row.jobs) {
      const id = job.externalId || job.url || `${job.company}|${job.title}`;
      const matched = wanted.filter((city) => mentionsCity(job.location, city));
      if (seen.has(id) || (!onlyWanted && !matched.length)) continue;
      seen.add(id);
      jobs.push(job);
      (matched.length ? matched : shared).forEach((city) => cities.add(city));
      fetchedAt ||= row.fetchedAt;
    }
  }
  return jobs.length ? { jobs, cities: [...cities], fetchedAt } : null;
}

/* Takes one search from today's allowance and returns a function that gives it back. */
async function reserveSearch(userId, plan) {
  const limit = dailyLimit(plan);
  const filter = { userId, day: today() };
  const bump = () =>
    SearchUsage.findOneAndUpdate(
      filter,
      { $inc: { count: 1 }, $setOnInsert: { expiresAt: new Date(Date.now() + 72 * HOUR) } },
      { upsert: true, new: true }
    );
  // Two first searches can race to create the row; the second try finds it.
  const usage = await bump().catch((error) => (error.code === 11000 ? bump() : Promise.reject(error)));
  const release = () => quietly(() => SearchUsage.updateOne(filter, { $inc: { count: -1 } }));

  if (usage.count > limit) {
    await release();
    const used = limit === 1 ? "today's new search" : `today's ${limit} new searches`;
    const upgrade = plan === "pro" ? "" : ` Pro gives you ${env.jobSearchesPerDayPro} a day.`;
    throw new ApiError(429, `You have used ${used}. Saved searches still work, or try again tomorrow.${upgrade}`);
  }
  const refundEmpty = () =>
    quietly(() =>
      SearchUsage.findOneAndUpdate(
        { ...filter, emptyRefunds: { $not: { $gte: UNCHARGED_EMPTY_PER_DAY } } },
        { $inc: { count: -1, emptyRefunds: 1 } }
      )
    );
  return { release, refundEmpty, remaining: limit - usage.count };
}

/*
 * `fetcher` performs the real request. `userId` applies the daily limit,
 * `refresh` skips the saved copy and `maxAgeHours` rejects copies that are too old.
 */
export async function cachedSearch(query, fetcher, { userId, plan, refresh = false, maxAgeHours } = {}) {
  const key = searchKey(query);
  const now = Date.now();

  const fromCities = (found, extra) => ({
    jobs: found.jobs,
    skipped: false,
    cache: { hit: true, fetchedAt: found.fetchedAt, cities: found.cities, ...extra }
  });

  if (!refresh && env.jobCacheDays > 0) {
    const saved = await quietly(() => JobSearchCache.findOne({ key, expiresAt: { $gt: new Date(now) } }).lean());
    const usable = saved && (!maxAgeHours || now - saved.fetchedAt.getTime() < maxAgeHours * HOUR);
    if (usable && saved.jobs.length) {
      return { jobs: saved.jobs, skipped: false, cache: { hit: true, fetchedAt: saved.fetchedAt } };
    }
    const nearby = await savedForCities(query, maxAgeHours);
    if (nearby) return fromCities(nearby, { apiEmpty: Boolean(usable) });
    if (usable) return { jobs: [], skipped: false, cache: { hit: true, fetchedAt: saved.fetchedAt, apiEmpty: true } };
  }

  const allowance = userId ? await reserveSearch(userId, plan) : null;
  let result;
  try {
    result = await fetcher(query);
  } catch (error) {
    await allowance?.release();
    throw error;
  }
  if (result.skipped) {
    await allowance?.release(); // nothing was sent, so nothing was spent
    return result;
  }

  const found = result.jobs?.length || 0;
  let remaining = allowance?.remaining;
  if (!found && (await allowance?.refundEmpty())) remaining += 1;

  const fetchedAt = new Date();
  if (env.jobCacheDays > 0) {
    // "Nothing found" is remembered too, but only for a day.
    const keepHours = found ? env.jobCacheDays * 24 : EMPTY_RESULT_HOURS;
    const jobs = (result.jobs || []).map((job) => ({ ...job, description: String(job.description || "").slice(0, 5000) }));
    await quietly(() =>
      JobSearchCache.updateOne(
        { key },
        { jobs, fetchedAt, expiresAt: new Date(fetchedAt.getTime() + keepHours * HOUR) },
        { upsert: true }
      )
    );
  }

  const usage = allowance ? { remaining } : {};
  if (!found && env.jobCacheDays > 0) {
    const nearby = await savedForCities(query, maxAgeHours);
    if (nearby) return fromCities(nearby, { apiEmpty: true, ...usage });
  }
  return { ...result, cache: { hit: false, fetchedAt, ...(found ? {} : { apiEmpty: true }), ...usage } };
}
