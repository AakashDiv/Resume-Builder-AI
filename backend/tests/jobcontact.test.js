/* Reading the apply-by-email details out of a job description. */
import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { readJobContact } from "../utils/jobContact.js";

const email = (text) => readJobContact(text).email;

describe("email written in a job post", () => {
  it("finds the address candidates are asked to write to", () => {
    assert.equal(email("Interested candidates can send their CV to priya@acme.test. Immediate joiners preferred."), "priya@acme.test");
    assert.equal(email("About us. Reach careers@acme.co.in"), "careers@acme.co.in");
  });

  it("prefers a hiring address over another one", () => {
    assert.equal(email("Contact info@acme.test for queries. Resume: hr.team@acme.test"), "hr.team@acme.test");
  });

  it("ignores addresses meant for something else", () => {
    assert.equal(email("If you need accommodation due to a disability, email help@acme.test"), "");
    assert.equal(email("Questions about your data: privacy@acme.test or noreply@acme.test"), "");
    assert.equal(email("Our founder is on chris@acme.test"), "");
    assert.equal(email("Apply on our website."), "");
  });

  it("flags free mail providers and requests for money", () => {
    const risky = readJobContact("Send resume to jobs.acme@gmail.com. A refundable security deposit is required.");
    assert.equal(risky.freeEmail, true);
    assert.equal(risky.asksPayment, true);
    const safe = readJobContact("Send resume to jobs@acme.test. We never charge any registration fee.");
    assert.equal(safe.freeEmail, false);
    assert.equal(safe.asksPayment, false);
  });
});
