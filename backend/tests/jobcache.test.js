/* Search cache and daily limit, against a throwaway local database. No network, no API credit. */
import assert from "node:assert/strict";
import { after, before, describe, it } from "node:test";
import mongoose from "mongoose";

process.env.MONGO_URI = `mongodb://127.0.0.1:27017/jobcache_test_${Date.now()}`;
process.env.JWT_SECRET ||= "unused-test-value";
process.env.JOB_CACHE_DAYS = "30";
process.env.JOB_SEARCHES_PER_DAY_FREE = "2";

let cachedSearch;
let JobSearchCache;
let calls = 0;
const fetcher = async () => ({ jobs: [{ title: `Job ${(calls += 1)}`, description: "x".repeat(9000) }], skipped: false });
const query = (role) => ({ role, location: "Noida", timeFilter: "Last 24 Hours" });

before(async () => {
  ({ cachedSearch } = await import("../services/jobSearchCache.service.js"));
  JobSearchCache = (await import("../models/JobSearchCache.js")).default;
  await mongoose.connect(process.env.MONGO_URI);
  await mongoose.syncIndexes();
});
after(async () => {
  await mongoose.connection.dropDatabase();
  await mongoose.disconnect();
});

describe("job search cache", () => {
  const user = new mongoose.Types.ObjectId();

  it("answers a repeat search without calling the API, for 30 days", async () => {
    const first = await cachedSearch(query("React Developer"), fetcher, { userId: user });
    const again = await cachedSearch(query("  react   developer "), fetcher, { userId: user });
    assert.equal(calls, 1);
    assert.equal(first.cache.hit, false);
    assert.equal(again.cache.hit, true);
    assert.equal(again.jobs[0].title, "Job 1");
    const saved = await JobSearchCache.findOne().lean();
    assert.equal(Math.round((saved.expiresAt - saved.fetchedAt) / 86_400_000), 30);
    assert.equal(saved.jobs[0].description.length, 5000);
    const indexes = await JobSearchCache.collection.indexes();
    assert.ok(indexes.some((index) => index.expireAfterSeconds === 0), "MongoDB removes expired entries");
  });

  it("fetches again on request or when the copy is too old for the caller", async () => {
    assert.equal((await cachedSearch(query("React Developer"), fetcher, { refresh: true })).jobs[0].title, "Job 2");
    await JobSearchCache.updateMany({}, { fetchedAt: new Date(Date.now() - 30 * 3_600_000) });
    assert.equal((await cachedSearch(query("React Developer"), fetcher, { maxAgeHours: 20 })).cache.hit, false);
  });

  it("limits paid searches per day but not saved ones", async () => {
    const free = new mongoose.Types.ObjectId();
    await cachedSearch(query("a"), fetcher, { userId: free });
    await cachedSearch(query("b"), fetcher, { userId: free });
    await assert.rejects(cachedSearch(query("c"), fetcher, { userId: free }), { statusCode: 429 });
    assert.equal((await cachedSearch(query("a"), fetcher, { userId: free })).cache.hit, true);
  });

  it("remembers an empty answer for a day and does not count the first three", async () => {
    const free = new mongoose.Types.ObjectId();
    let asked = 0;
    const nothing = async () => { asked += 1; return { jobs: [], skipped: false }; };
    for (let i = 0; i < 3; i += 1) {
      assert.equal((await cachedSearch(query(`empty${i}`), nothing, { userId: free })).cache.remaining, 2);
    }
    assert.equal((await cachedSearch(query("empty0"), nothing, { userId: free })).cache.hit, true);
    assert.equal(asked, 3);
    const saved = await JobSearchCache.findOne({ key: /^empty0\|/ }).lean();
    assert.equal(Math.round((saved.expiresAt - saved.fetchedAt) / 3_600_000), 24);
    assert.equal((await cachedSearch(query("empty3"), nothing, { userId: free })).cache.remaining, 1);
  });

  it("does not charge for failed or unconfigured searches", async () => {
    const free = new mongoose.Types.ObjectId();
    for (let i = 0; i < 4; i += 1) {
      await assert.rejects(cachedSearch(query(`fail${i}`), async () => { throw new Error("down"); }, { userId: free }), /down/);
      await cachedSearch(query(`none${i}`), async () => ({ jobs: [], skipped: true }), { userId: free });
    }
    assert.equal((await cachedSearch(query("works"), fetcher, { userId: free })).cache.remaining, 1);
  });
});
