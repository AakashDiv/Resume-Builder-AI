/*
 * Saves JSearch answers so repeating a search costs no API credit, and limits how
 * many paid searches each user can make in a day.
 */
import JobSearchCache from "../models/JobSearchCache.js";
import SearchUsage from "../models/SearchUsage.js";
import ApiError from "../utils/ApiError.js";
import { env } from "../config/env.js";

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

  if (!refresh && env.jobCacheDays > 0) {
    const saved = await quietly(() => JobSearchCache.findOne({ key, expiresAt: { $gt: new Date(now) } }).lean());
    if (saved && (!maxAgeHours || now - saved.fetchedAt.getTime() < maxAgeHours * HOUR)) {
      return { jobs: saved.jobs, skipped: false, cache: { hit: true, fetchedAt: saved.fetchedAt } };
    }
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

  return { ...result, cache: { hit: false, fetchedAt, ...(allowance ? { remaining } : {}) } };
}
