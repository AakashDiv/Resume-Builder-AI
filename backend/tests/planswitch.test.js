/* On a live server only the listed accounts may switch Pro on and off. */
import assert from "node:assert/strict";
import { it } from "node:test";

process.env.MONGO_URI ||= "mongodb://127.0.0.1:27017/unused";
process.env.JWT_SECRET ||= "unused-test-value";
process.env.NODE_ENV = "production";
process.env.PLAN_TEST_EMAILS = " Tester@Example.com , second@example.com";

it("limits plan testing to the listed accounts in production", async () => {
  const { canSwitchPlan } = await import("../utils/planSwitch.js");
  assert.equal(canSwitchPlan({ email: "tester@example.com" }), true);
  assert.equal(canSwitchPlan({ email: "second@example.com" }), true);
  assert.equal(canSwitchPlan({ email: "someone@example.com" }), false);
  assert.equal(canSwitchPlan({}), false);
});
