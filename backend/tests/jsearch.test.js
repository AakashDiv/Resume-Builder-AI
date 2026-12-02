/* JSearch request and response handling. The network is stubbed: no key is used and no quota spent. */
import assert from "node:assert/strict";
import { after, before, describe, it } from "node:test";

process.env.MONGO_URI ||= "mongodb://127.0.0.1:27017/unused";
process.env.JWT_SECRET ||= "unused-test-value";
// Set before the config loads, so values in local .env files cannot leak into the test.
process.env.OPENWEBNINJA_API_KEY = "placeholder-for-test";
process.env.RAPIDAPI_KEY = "";
process.env.JSEARCH_COUNTRY = "in";

const realFetch = globalThis.fetch;
let requests = [];
let reply;
let fetchJobsFromJSearch;

before(async () => {
  ({ fetchJobsFromJSearch } = await import("../services/scraper.service.js"));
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
    assert.deepEqual(requests.map((item) => item.url.searchParams.get("date_posted")), ["3days", "week"]);
  });

  it("reports the provider's error", async () => {
    reply = { status: 403, body: { message: "Invalid API key" } };
    await assert.rejects(fetchJobsFromJSearch({ role: "x" }), /Invalid API key/);
  });
});
