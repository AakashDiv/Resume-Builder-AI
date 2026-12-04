import { validationResult } from "express-validator";
import asyncHandler from "../utils/asyncHandler.js";
import ApiError from "../utils/ApiError.js";
import { executeScraper } from "../services/scraper.service.js";
import { runMatchCalculationForUser, upsertJobsFromRows } from "../services/match.service.js";
import { deleteSearch, getSearch, listSearches, saveSearch } from "../services/searchHistory.service.js";

export const runScraper = asyncHandler(async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    throw new ApiError(400, errors.array()[0].msg);
  }

  const body = req.body || {};
  const data = await executeScraper({ ...body, refresh: body.refresh === true, userId: req.user._id, plan: req.user.plan });
  // The results are already paid for, so a history problem must not lose them.
  await saveSearch(req.user._id, body, data).catch((error) => console.warn("[search-history]", error.message));
  const savedJobs = await upsertJobsFromRows(data.jobs || []);

  let matchSummary = {
    processedJobs: 0,
    matchesComputed: 0,
    autoQueuedCount: 0,
    queuedCount: 0
  };

  if (savedJobs.length) {
    try {
      matchSummary = await runMatchCalculationForUser(req.user._id, { jobs: savedJobs });
    } catch (error) {
      if (!(error instanceof ApiError) || error.statusCode !== 400) {
        throw error;
      }
    }
  }

  res.status(200).json({
    message: "Search completed",
    jobs: data.jobs,
    hiddenCount: data.hiddenCount,
    source: data.source,
    cache: data.cache,
    savedJobsCount: savedJobs.length,
    matchedJobsCount: matchSummary.matchesComputed,
    autoQueuedCount: matchSummary.autoQueuedCount
  });
});

export const searchHistory = asyncHandler(async (req, res) => {
  res.status(200).json({ searches: await listSearches(req.user._id) });
});

export const searchHistoryEntry = asyncHandler(async (req, res) => {
  res.status(200).json({ search: await getSearch(req.user._id, req.params.id) });
});

export const removeSearchHistoryEntry = asyncHandler(async (req, res) => {
  await deleteSearch(req.user._id, req.params.id);
  res.status(200).json({ message: "Removed from your history." });
});
