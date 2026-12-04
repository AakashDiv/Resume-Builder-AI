/* Keeps each user's recent job searches so the results survive a page refresh. */
import mongoose from "mongoose";
import SearchHistory from "../models/SearchHistory.js";
import ApiError from "../utils/ApiError.js";
import { env } from "../config/env.js";
import { searchKey } from "./jobSearchCache.service.js";
import { filterByPlatforms } from "./scraper.service.js";

const DAY = 24 * 60 * 60 * 1000;
const MAX_PER_USER = 50;
const SUMMARY = "role location timeFilter platforms jobCount hiddenCount fetchedAt searchedAt";

const text = (value) => String(value || "").trim().slice(0, 200);

export async function saveSearch(userId, query, data) {
  const jobs = (data.jobs || []).map((job) => ({ ...job, description: String(job.description || "").slice(0, 5000) }));
  if (!env.searchHistoryDays) return;

  const now = new Date();
  const search = { role: text(query.role), location: text(query.location), timeFilter: text(query.timeFilter) };
  const entry = { userId, key: searchKey(search) };
  // An empty answer must not wipe the jobs an earlier run of this search showed.
  if (!jobs.length && (await SearchHistory.exists({ ...entry, jobCount: { $gt: 0 }, expiresAt: { $gt: now } }))) return;
  await SearchHistory.updateOne(
    entry,
    {
      ...search,
      platforms: (query.platforms || []).map(text).slice(0, 10),
      jobs,
      jobCount: jobs.length,
      hiddenCount: data.hiddenCount || 0,
      fetchedAt: data.cache?.fetchedAt || now,
      searchedAt: now,
      expiresAt: new Date(now.getTime() + env.searchHistoryDays * DAY)
    },
    { upsert: true }
  );

  const extra = await SearchHistory.find({ userId }).sort({ searchedAt: -1 }).skip(MAX_PER_USER).select("_id").lean();
  if (extra.length) await SearchHistory.deleteMany({ _id: { $in: extra.map((item) => item._id) } });
}

/* MongoDB removes expired rows about once a minute, so they are filtered out here too. */
const current = (userId) => ({ userId, expiresAt: { $gt: new Date() } });

export const listSearches = (userId) =>
  SearchHistory.find(current(userId)).sort({ searchedAt: -1 }).limit(MAX_PER_USER).select(SUMMARY).lean();

function ownEntry(userId, id) {
  if (!mongoose.isValidObjectId(id)) throw new ApiError(404, "That search is no longer in your history.");
  return { ...current(userId), _id: id };
}

export async function getSearch(userId, id) {
  const search = await SearchHistory.findOne(ownEntry(userId, id)).select(`${SUMMARY} jobs`).lean();
  if (!search) throw new ApiError(404, "That search is no longer in your history.");
  // Entries saved under the earlier rule can still hold jobs from sites that were not selected.
  const { jobs, hiddenCount } = filterByPlatforms(search.jobs, search.platforms);
  return { ...search, jobs, jobCount: jobs.length, hiddenCount: (search.hiddenCount || 0) + hiddenCount };
}

export const deleteSearch = (userId, id) => SearchHistory.deleteOne(ownEntry(userId, id));
