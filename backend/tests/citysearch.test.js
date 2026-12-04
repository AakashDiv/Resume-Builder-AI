/* Saved jobs are reused by city. Throwaway local database, no network, no API credit. */
import assert from "node:assert/strict";
import { after, before, describe, it } from "node:test";
import mongoose from "mongoose";

process.env.MONGO_URI = `mongodb://127.0.0.1:27017/citysearch_test_${Date.now()}`;
process.env.JWT_SECRET ||= "unused-test-value";
process.env.JOB_CACHE_DAYS = "30";
process.env.JSEARCH_COUNTRY = "in";

let cachedSearch;
let calls = 0;
const empty = async () => {
  calls += 1;
  return { jobs: [], skipped: false };
};
const found = (...places) => async () => ({
  jobs: places.map((location) => ({ externalId: location, title: "Developer", location })),
  skipped: false
});
const query = (location, role = "React Developer") => ({ role, location, timeFilter: "Last 7 Days" });
const places = (result) => result.jobs.map((job) => job.location).sort();

before(async () => {
  ({ cachedSearch } = await import("../services/jobSearchCache.service.js"));
  await mongoose.connect(process.env.MONGO_URI);
  await mongoose.syncIndexes();
  await cachedSearch(query("Noida"), found("Noida, UP"));
  await cachedSearch(query("Pune, Gurgaon"), found("Pune", "Gurugram, Haryana"));
});
after(async () => {
  await mongoose.connection.dropDatabase();
  await mongoose.disconnect();
});

describe("saved jobs by city", () => {
  it("shows saved jobs for any city asked for, without calling the API", async () => {
    const result = await cachedSearch(query("Delhi, Noida, Gurgram"), empty);
    assert.equal(calls, 0);
    assert.deepEqual(places(result), ["Gurugram, Haryana", "Noida, UP"]);
    assert.deepEqual([...result.cache.cities].sort(), ["gurugram", "noida"]);
  });

  it("calls the API on request and falls back to saved jobs when it finds nothing", async () => {
    const result = await cachedSearch(query("Delhi, Noida"), empty, { refresh: true });
    assert.equal(calls, 1);
    assert.equal(result.cache.apiEmpty, true);
    assert.deepEqual(places(result), ["Noida, UP"]);
  });

  it("says nothing was found when no city has saved jobs, and remembers that", async () => {
    const first = await cachedSearch(query("Jaipur, India"), empty);
    const again = await cachedSearch(query("Jaipur, India"), empty);
    assert.equal(calls, 2);
    assert.equal(first.cache.apiEmpty, true);
    assert.equal(again.cache.apiEmpty, true);
    assert.equal(again.jobs.length, 0);
  });

  it("does not mix roles", async () => {
    const result = await cachedSearch(query("Noida", "Accountant"), empty);
    assert.equal(result.jobs.length, 0);
  });
});
