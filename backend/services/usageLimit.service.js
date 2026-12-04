/*
 * Per-user allowances for features that are limited by plan.
 * Days and months follow India time.
 */
import UsageCounter from "../models/UsageCounter.js";
import ApiError from "../utils/ApiError.js";
import { env } from "../config/env.js";

const DAY = 24 * 60 * 60 * 1000;

const indiaDate = () => new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata" }).format(new Date());

const FEATURES = {
  atsScore: {
    name: "ATS score checks",
    period: "day",
    key: indiaDate,
    keepDays: 3,
    limit: (plan) => (plan === "pro" ? env.atsScoresPerDayPro : env.atsScoresPerDayFree),
    proLimit: () => env.atsScoresPerDayPro
  },
  aiImprove: {
    name: "AI resume improvements",
    period: "month",
    key: () => indiaDate().slice(0, 7),
    keepDays: 40,
    limit: (plan) => (plan === "pro" ? env.aiImprovesPerMonthPro : env.aiImprovesPerMonthFree),
    proLimit: () => env.aiImprovesPerMonthPro
  }
};

function limitMessage(feature, plan, limit) {
  const when = feature.period === "day" ? "today" : "this month";
  const next = feature.period === "day" ? "Try again tomorrow." : "The count starts again on the 1st.";
  const upgrade = plan === "pro" ? "" : ` Pro gives you ${feature.proLimit()} a ${feature.period}.`;
  return `You have used all ${limit} ${feature.name} for ${when}. ${next}${upgrade}`;
}

/* Takes one use from the allowance. `release` gives it back when nothing was delivered. */
export async function reserveUsage(user, featureId) {
  const feature = FEATURES[featureId];
  const limit = feature.limit(user.plan);
  const filter = { userId: user._id, feature: featureId, period: feature.key() };
  const bump = () =>
    UsageCounter.findOneAndUpdate(
      filter,
      { $inc: { count: 1 }, $setOnInsert: { expiresAt: new Date(Date.now() + feature.keepDays * DAY) } },
      { upsert: true, new: true }
    );
  // Two first requests can race to create the row; the second try finds it.
  const usage = await bump().catch((error) => (error.code === 11000 ? bump() : Promise.reject(error)));
  const release = () =>
    UsageCounter.updateOne(filter, { $inc: { count: -1 } }).catch((error) => console.warn("[usage]", error.message));

  if (usage.count > limit) {
    await release();
    throw new ApiError(429, limitMessage(feature, user.plan, limit));
  }

  return { release, usage: { limit, remaining: limit - usage.count, period: feature.period } };
}
