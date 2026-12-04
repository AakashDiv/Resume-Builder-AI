import { env } from "../config/env.js";
import ApiError from "../utils/ApiError.js";
import { cachedSearch } from "./jobSearchCache.service.js";
import { readJobContact } from "../utils/jobContact.js";

function cleanText(value) {
  return String(value || "")
    .replace(/\s+/g, " ")
    .trim();
}

function buildLocation(job = {}) {
  const parts = [
    job.job_city,
    job.job_state,
    job.job_country
  ].filter(Boolean);

  return cleanText(job.job_location || parts.join(", "));
}

function buildSalary(job = {}) {
  const min = job.job_min_salary;
  const max = job.job_max_salary;
  const currency = job.job_salary_currency || "";
  const period = job.job_salary_period || "";

  if (!min && !max) {
    return cleanText(job.job_salary || "");
  }

  return cleanText([
    currency,
    [min, max].filter(Boolean).join(" - "),
    period
  ].filter(Boolean).join(" "));
}

/* The other sites where the same posting can be applied to. */
function readApplyOptions(job = {}) {
  if (!Array.isArray(job.apply_options)) return [];
  return job.apply_options
    .map((option) => ({ publisher: cleanText(option?.publisher), link: cleanText(option?.apply_link) }))
    .filter((option) => option.publisher && option.link)
    .slice(0, 10);
}

function normalizeJSearchJob(job = {}) {
  const applyOptions = readApplyOptions(job);
  const externalId = cleanText(job.job_id || job.job_apply_link || job.job_google_link);
  const applyUrl = cleanText(job.job_apply_link || job.job_google_link || applyOptions[0]?.link || "");

  return {
    externalId,
    platform: cleanText(job.job_publisher || "JSearch"),
    title: cleanText(job.job_title),
    company: cleanText(job.employer_name),
    location: buildLocation(job),
    description: cleanText(job.job_description),
    contact: readJobContact(cleanText(job.job_description)), // read before any trimming
    salary: buildSalary(job),
    applyUrl,
    url: applyUrl,
    applyOptions,
    source: "JSearch",
    datePosted: job.job_posted_at_datetime_utc || "",
    posted_at: job.job_posted_at_datetime_utc || job.job_posted_at_timestamp || "",
    employmentType: cleanText(job.job_employment_type || "")
  };
}

function getDedupeKey(job = {}) {
  return cleanText(
    job.externalId ||
    job.job_id ||
    job.applyUrl ||
    job.url ||
    [job.platform, job.company, job.title, job.location].filter(Boolean).join("|")
  ).toLowerCase();
}

export function dedupeJobs(jobs = []) {
  const seen = new Set();
  const result = [];

  for (const job of jobs) {
    const key = getDedupeKey(job);
    if (!key || seen.has(key)) {
      continue;
    }
    seen.add(key);
    result.push(job);
  }

  return result;
}

function mapTimeFilterToJSearch(timeFilter = "") {
  const value = String(timeFilter).toLowerCase();
  if (value.includes("24") || value.includes("today")) return "today";
  if (/\b3\s*d/.test(value)) return "3days";
  // JSearch has no 5 day filter; anything of that length is its "week".
  if (/\b[57]\s*d/.test(value) || value.includes("week")) return "week";
  if (value.includes("month")) return "month";
  return "all";
}

/*
 * JSearch is sold in two places with different addresses, headers and response shapes.
 * An OpenWeb Ninja key is used when present, otherwise a RapidAPI key.
 */
function jsearchProvider() {
  if (env.openWebNinjaApiKey) {
    return {
      url: "https://api.openwebninja.com/jsearch/search-v2",
      headers: { "x-api-key": env.openWebNinjaApiKey }
    };
  }
  if (env.rapidApiKey) {
    return {
      url: `https://${env.jsearchHost}/search`,
      headers: { "x-rapidapi-key": env.rapidApiKey, "x-rapidapi-host": env.jsearchHost },
      page: "1"
    };
  }
  return null;
}

function buildJSearchQuery(role = "", location = "") {
  const roleText = cleanText(role || "developer");
  const locationText = cleanText(location);
  return locationText ? `${roleText} jobs in ${locationText}` : `${roleText} jobs`;
}

export async function fetchJobsFromJSearch({ role = "", location = "", timeFilter = "Last 7 Days", country = env.jsearchCountry } = {}) {
  const provider = jsearchProvider();
  if (!provider) {
    return {
      jobs: [],
      skipped: true,
      reason: "OPENWEBNINJA_API_KEY or RAPIDAPI_KEY is not configured"
    };
  }

  const params = new URLSearchParams({
    query: buildJSearchQuery(role, location),
    ...(provider.page ? { page: provider.page } : {}),
    num_pages: String(env.jsearchNumPages),
    country: String(country || "us").toLowerCase(),
    date_posted: mapTimeFilterToJSearch(timeFilter)
  });

  const response = await fetch(`${provider.url}?${params.toString()}`, {
    method: "GET",
    headers: provider.headers,
    signal: AbortSignal.timeout(30000)
  });

  const payload = await response.json().catch(() => ({}));

  if (!response.ok) {
    const message = payload?.message || payload?.error || `JSearch request failed with status ${response.status}`;
    throw Object.assign(new Error(message), { providerStatus: response.status });
  }

  const rows = Array.isArray(payload?.data) ? payload.data : payload?.data?.jobs;
  const jobs = Array.isArray(rows)
    ? rows.map(normalizeJSearchJob).filter((job) => job.title)
    : [];

  return {
    jobs: dedupeJobs(jobs),
    skipped: false,
    request: {
      query: params.get("query"),
      page: Number(params.get("page")),
      numPages: Number(params.get("num_pages")),
      country: params.get("country"),
      datePosted: params.get("date_posted")
    }
  };
}

/* The platforms offered on the search page. */
const PLATFORM_KEYS = ["linkedin", "indeed", "naukri", "foundit", "glassdoor"];

const plain = (value) => String(value || "").toLowerCase().replace(/[^a-z0-9]/g, "");

/*
 * JSearch cannot be asked for particular sites, so its answer is narrowed here.
 * A posting from elsewhere is kept when it can also be applied to on a chosen site.
 * Choosing every platform (or none) shows everything, including other sites.
 */
export function filterByPlatforms(jobs = [], platforms = []) {
  const wanted = PLATFORM_KEYS.filter((key) => (platforms || []).some((name) => plain(name) === key));
  const showAll = !wanted.length || wanted.length === PLATFORM_KEYS.length;
  const chosen = (publisher) => wanted.some((key) => plain(publisher).includes(key));
  const shown = [];

  for (const { applyOptions = [], ...job } of jobs) {
    if (showAll || chosen(job.platform)) {
      shown.push(job);
      continue;
    }
    const option = applyOptions.find((item) => chosen(item.publisher));
    if (option) shown.push({ ...job, platform: option.publisher, applyUrl: option.link, url: option.link });
  }

  return { jobs: shown, hiddenCount: jobs.length - shown.length };
}

/* A saved answer to a "recent jobs" search goes out of date much sooner than a broad one. */
function savedCopyMaxHours(timeFilter) {
  return { today: 24, "3days": 72 }[mapTimeFilterToJSearch(timeFilter)];
}

/* What the user is told when the search service fails. The real reason is only logged. */
function explainFailure(error) {
  const status = error.providerStatus;
  if (status === 401 || status === 403) {
    return new ApiError(502, "Job search is unavailable because the search service rejected our key or subscription.");
  }
  if (status === 429) {
    return new ApiError(503, "Job search has reached the search service's quota. Please try again later.");
  }
  if (error.name === "TimeoutError" || error.name === "AbortError") {
    return new ApiError(504, "The job search took too long. Please try again.");
  }
  return new ApiError(502, "The job search service is not responding. Please try again in a few minutes.");
}

export async function executeScraper({ role = "", location = "", platforms = [], timeFilter = "Last 7 Days", userId, plan, refresh = false }) {
  let result;
  try {
    result = await cachedSearch({ role, location, timeFilter }, fetchJobsFromJSearch, {
      userId,
      plan,
      refresh,
      maxAgeHours: savedCopyMaxHours(timeFilter)
    });
  } catch (error) {
    if (error instanceof ApiError) throw error; // the user's own daily limit
    console.warn("[job-search]", error.providerStatus || error.name, error.message);
    throw explainFailure(error);
  }

  if (result.skipped) {
    console.warn("[job-search]", result.reason);
    throw new ApiError(503, "Job search is not set up on this server yet.");
  }

  const { jobs, hiddenCount } = filterByPlatforms(dedupeJobs(result.jobs), platforms);
  // Results saved before contacts were read get theirs from the saved description.
  const withContact = jobs.map((job) => ({ ...job, contact: job.contact || readJobContact(job.description) }));
  return { jobs: withContact, hiddenCount, source: "jsearch", cache: result.cache };
}
