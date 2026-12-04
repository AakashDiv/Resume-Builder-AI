/* JSearch request and response handling. The network is stubbed: no key is used and no quota spent. */
import assert from "node:assert/strict";
import { after, before, describe, it } from "node:test";

process.env.MONGO_URI ||= "mongodb://127.0.0.1:27017/unused";
process.env.JWT_SECRET ||= "unused-test-value";
// Set before the config loads, so values in local .env files cannot leak into the test.
process.env.OPENWEBNINJA_API_KEY = "placeholder-for-test";
process.env.RAPIDAPI_KEY = "";
process.env.JSEARCH_COUNTRY = "in";
process.env.JOB_CACHE_DAYS = "0"; // no database in these tests

const realFetch = globalThis.fetch;
let requests = [];
let reply;
let fetchJobsFromJSearch;
let executeScraper;
let filterByPlatforms;

before(async () => {
  ({ fetchJobsFromJSearch, executeScraper, filterByPlatforms } = await import("../services/scraper.service.js"));
  globalThis.fetch = async (url, options) => {
    requests.push({ url: new URL(url), headers: options.headers });
    return new Response(JSON.stringify(reply.body), { status: reply.status || 200 });
  };
});
after(() => {
  globalThis.fetch = realFetch;
});

const job = { job_id: "1", job_title: "React Developer", employer_name: "Acme", job_description: "Work with React", job_apply_link: "https://example.test/apply", job_publisher: "LinkedIn" };

describe("JSearch through OpenWeb Ninja", () => {
  it("calls search-v2 with the key header and reads the jobs", async () => {
    requests = [];
    reply = { body: { data: { jobs: [job], cursor: "next" } } };
    const result = await fetchJobsFromJSearch({ role: "React Developer", location: "Noida", timeFilter: "Last 24 Hours" });

    const [request] = requests;
    assert.equal(request.url.origin + request.url.pathname, "https://api.openwebninja.com/jsearch/search-v2");
    assert.equal(request.headers["x-api-key"], "placeholder-for-test");
    assert.equal(request.url.searchParams.get("query"), "React Developer jobs in Noida");
    assert.equal(request.url.searchParams.get("country"), "in");
    assert.equal(request.url.searchParams.get("date_posted"), "today");
    assert.equal(result.jobs[0].title, "React Developer");
    assert.equal(result.jobs[0].applyUrl, "https://example.test/apply");
  });

  it("maps the other date filters and accepts a plain list", async () => {
    requests = [];
    reply = { body: { data: [job] } };
    assert.equal((await fetchJobsFromJSearch({ role: "x", timeFilter: "Last 3 Days" })).jobs.length, 1);
    await fetchJobsFromJSearch({ role: "x", timeFilter: "Last 5 Days" });
    await fetchJobsFromJSearch({ role: "x", timeFilter: "Last 7 Days" });
    assert.deepEqual(requests.map((item) => item.url.searchParams.get("date_posted")), ["3days", "week", "week"]);
  });

  it("never uses a date as the apply link", async () => {
    reply = { body: { data: [{ job_id: "2", job_title: "Tester", job_offer_expiration_datetime_utc: "2026-12-31T00:00:00Z" }] } };
    assert.equal((await fetchJobsFromJSearch({ role: "x" })).jobs[0].applyUrl, "");
    reply = { body: { data: [{ job_id: "3", job_title: "Tester", apply_options: [{ publisher: "Indeed", apply_link: "https://example.test/in" }] }] } };
    assert.equal((await fetchJobsFromJSearch({ role: "x" })).jobs[0].applyUrl, "https://example.test/in");
  });

  it("narrows results to the chosen platforms", () => {
    const jobs = [
      { title: "A", platform: "LinkedIn", url: "a" },
      { title: "B", platform: "Naukri.com", url: "b" },
      { title: "C", platform: "Some Board", url: "c", applyOptions: [{ publisher: "LinkedIn", link: "c-li" }] },
      { title: "D", platform: "Some Board", url: "d" }
    ];
    const linkedin = filterByPlatforms(jobs, ["LinkedIn"]);
    assert.deepEqual(linkedin.jobs.map((item) => item.url), ["a", "c-li"]);
    assert.equal(linkedin.hiddenCount, 2);
    assert.deepEqual(filterByPlatforms(jobs, ["Naukri"]).jobs.map((item) => item.title), ["B"]);
    const all = filterByPlatforms(jobs, ["LinkedIn", "Indeed", "Naukri", "Foundit", "Glassdoor"]);
    assert.deepEqual(all.jobs.map((item) => item.url), ["a", "b", "c-li"]);
    assert.equal(all.hiddenCount, 1);
    assert.equal(filterByPlatforms(jobs, []).jobs.length, 4);
  });

  it("tells the user clearly when the search service fails", async () => {
    reply = { status: 403, body: { message: "You are not subscribed to this API." } };
    await assert.rejects(executeScraper({ role: "x" }), { statusCode: 502, message: /rejected our key or subscription/ });
    reply = { status: 429, body: {} };
    await assert.rejects(executeScraper({ role: "x" }), { statusCode: 503, message: /quota/ });
  });

  it("reports the provider's error", async () => {
    reply = { status: 403, body: { message: "Invalid API key" } };
    await assert.rejects(fetchJobsFromJSearch({ role: "x" }), /Invalid API key/);
  });
});
