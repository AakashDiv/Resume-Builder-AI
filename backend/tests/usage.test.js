/* Plan allowances, against a throwaway local database. */
import assert from "node:assert/strict";
import { after, before, describe, it } from "node:test";
import mongoose from "mongoose";

process.env.MONGO_URI = `mongodb://127.0.0.1:27017/usage_test_${Date.now()}`;
process.env.JWT_SECRET ||= "unused-test-value";
for (const name of ["ATS_SCORES_PER_DAY_FREE", "ATS_SCORES_PER_DAY_PRO", "AI_IMPROVES_PER_MONTH_FREE", "AI_IMPROVES_PER_MONTH_PRO"]) delete process.env[name];

let reserveUsage;

before(async () => {
  ({ reserveUsage } = await import("../services/usageLimit.service.js"));
  await mongoose.connect(process.env.MONGO_URI);
  await mongoose.syncIndexes();
});
after(async () => {
  await mongoose.connection.dropDatabase();
  await mongoose.disconnect();
});

const account = (plan) => ({ _id: new mongoose.Types.ObjectId(), plan });

describe("plan allowances", () => {
  it("gives a free account three AI improvements a month and Pro a hundred", async () => {
    const free = account("free");
    for (let i = 0; i < 3; i += 1) await reserveUsage(free, "aiImprove");
    await assert.rejects(reserveUsage(free, "aiImprove"), { statusCode: 429, message: /Pro gives you 100 a month/ });
    assert.equal((await reserveUsage(account("pro"), "aiImprove")).usage.remaining, 99);
  });

  it("gives back a use that delivered nothing, and counts each feature separately", async () => {
    const free = account("free");
    for (let i = 0; i < 5; i += 1) await (await reserveUsage(free, "atsScore")).release();
    assert.equal((await reserveUsage(free, "atsScore")).usage.remaining, 2);
    assert.equal((await reserveUsage(free, "aiImprove")).usage.remaining, 2);
  });

  it("does not let parallel requests pass the limit", async () => {
    const free = account("free");
    const results = await Promise.allSettled(Array.from({ length: 8 }, () => reserveUsage(free, "atsScore")));
    assert.equal(results.filter((result) => result.status === "fulfilled").length, 3);
  });
});
