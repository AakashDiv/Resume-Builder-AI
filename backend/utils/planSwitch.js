import { env } from "../config/env.js";

/*
 * Who may turn Pro on and off without paying: everyone in local development,
 * and on a live server only the accounts listed in PLAN_TEST_EMAILS.
 */
export function canSwitchPlan(user) {
  if (env.allowTestProUpgrade && env.nodeEnv !== "production") return true;
  return env.planTestEmails.includes(String(user?.email || "").toLowerCase());
}
