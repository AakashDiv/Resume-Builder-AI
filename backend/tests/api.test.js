/*
 * API tests. They start the real server against a throwaway local database,
 * which is deleted afterwards. Requires MongoDB on localhost.
 */
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { createHash, randomBytes } from "node:crypto";
import { after, before, describe, it } from "node:test";
import { fileURLToPath } from "node:url";
import mongoose from "mongoose";

const PORT = 5077;
const DB = `mongodb://127.0.0.1:27017/api_test_${Date.now()}`;
const API = `http://127.0.0.1:${PORT}/api`;
const PASSWORD = `Test-${randomBytes(8).toString("hex")}9A`;
let server;
let output = "";

async function call(method, url, token, body) {
  const response = await fetch(API + url, {
    method,
    headers: { "Content-Type": "application/json", ...(token ? { Authorization: `Bearer ${token}` } : {}) },
    body: body ? JSON.stringify(body) : undefined
  });
  return { status: response.status, body: await response.json().catch(() => ({})) };
}

let counter = 0;
async function newUser({ pro = true } = {}) {
  const email = `user${(counter += 1)}-${Date.now()}@example.test`;
  const { body } = await call("POST", "/auth/register", null, { name: "Test User", email, password: PASSWORD });
  if (pro) await call("POST", "/billing/test-pro", body.token);
  return { email, token: body.token };
}

const resume = (name) => ({
  title: name,
  templateId: "modern-professional-2",
  plainText: `${name} React and Node.js developer`,
  data: { header: { fullName: name }, skills: { primarySkills: "React, Node.js" } }
});

before(async () => {
  server = spawn(process.execPath, ["server.js"], {
    cwd: fileURLToPath(new URL("..", import.meta.url)),
    env: {
      ...process.env, MONGO_URI: DB, PORT: String(PORT), NODE_ENV: "development", JWT_SECRET: randomBytes(32).toString("hex"),
      OPENAI_API_KEY: "", RAPIDAPI_KEY: "", OPENWEBNINJA_API_KEY: "", EMAIL_ENABLED: "false", QUEUE_ENABLED: "false", SCHEDULER_ENABLED: "false"
    }
  });
  server.stdout.on("data", (chunk) => (output += chunk));
  server.stderr.on("data", (chunk) => (output += chunk));
  for (let attempt = 0; attempt < 400; attempt += 1) {
    try {
      if ((await fetch(`${API}/health`)).ok) return;
    } catch {
      await new Promise((resolve) => setTimeout(resolve, 300));
    }
  }
  throw new Error(`Server did not start:\n${output}`);
});

after(async () => {
  server?.kill();
  const connection = await mongoose.createConnection(DB).asPromise();
  await connection.dropDatabase();
  await connection.close();
});

describe("plan limits", () => {
  it("allows a free account three ATS score checks a day and Pro more", async () => {
    const body = { resumeText: "React and Node.js developer with five years of experience.", jobDescriptionText: "We need experience with React and GraphQL." };
    const free = await newUser({ pro: false });
    for (const remaining of [2, 1, 0]) {
      const score = await call("POST", "/resume/score", free.token, body);
      assert.equal(score.status, 200);
      assert.equal(score.body.usage.remaining, remaining);
    }
    const blocked = await call("POST", "/resume/score", free.token, body);
    assert.equal(blocked.status, 429);
    assert.match(blocked.body.message, /Pro gives you 20 a day/);
    await call("POST", "/billing/test-pro", free.token);
    const upgraded = await call("POST", "/resume/score", free.token, body);
    assert.equal(upgraded.status, 200);
    assert.equal(upgraded.body.usage.limit, 20);
  });
});

describe("job search history", () => {
  it("keeps a user's results for 30 days and hides them from others", async () => {
    await mongoose.connect(DB);
    await mongoose.connection.collection("jobsearchcaches").insertOne({
      key: "history tester|pune|last 7 days|in", fetchedAt: new Date(), expiresAt: new Date(Date.now() + 86400000),
      jobs: [{ externalId: "h1", title: "History Tester", company: "Demo", platform: "LinkedIn", url: "https://example.test/h1", description: "Testing work" }]
    });
    await mongoose.disconnect();

    const owner = await newUser({ pro: false });
    const other = await newUser({ pro: false });
    const query = { role: "History Tester", location: "Pune", timeFilter: "Last 7 Days", platforms: ["LinkedIn"] };
    for (let i = 0; i < 2; i += 1) assert.equal((await call("POST", "/scraper/run", owner.token, { ...query })).status, 200);

    const { body } = await call("GET", "/scraper/history", owner.token);
    assert.equal(body.searches.length, 1);
    assert.equal(body.searches[0].jobCount, 1);
    assert.equal(body.searches[0].jobs, undefined);
    const path = `/scraper/history/${body.searches[0]._id}`;
    assert.equal((await call("GET", path, owner.token)).body.search.jobs[0].title, "History Tester");

    assert.equal((await call("GET", "/scraper/history", other.token)).body.searches.length, 0);
    assert.equal((await call("GET", path, other.token)).status, 404);
    await call("DELETE", path, other.token);
    assert.equal((await call("GET", path, owner.token)).status, 200);
    await call("DELETE", path, owner.token);
    assert.equal((await call("GET", path, owner.token)).status, 404);
    assert.equal((await call("GET", "/scraper/history")).status, 401);
  });
});

describe("saved resumes", () => {
  it("are private to their owner and keep one primary", async () => {
    const owner = await newUser();
    const other = await newUser();
    assert.equal((await call("GET", "/resumes")).status, 401);

    const first = (await call("POST", "/resumes", owner.token, resume("First"))).body.item;
    const second = (await call("POST", "/resumes", owner.token, { ...resume("Second"), isPrimary: true })).body.item;
    assert.equal(first.isPrimary, true);
    assert.equal(second.isPrimary, false);

    assert.equal((await call("GET", `/resumes/${first.id}`, other.token)).status, 404);
    assert.equal((await call("PUT", `/resumes/${first.id}`, other.token, { title: "x" })).status, 404);
    assert.equal((await call("DELETE", `/resumes/${first.id}`, other.token)).status, 404);

    assert.equal((await call("DELETE", `/resumes/${first.id}`, owner.token)).status, 204);
    const left = (await call("GET", "/resumes", owner.token)).body.items;
    assert.deepEqual(left.map((item) => [item.title, item.isPrimary]), [["Second", true]]);
  });
});

describe("application tracker", () => {
  it("records applications safely", async () => {
    const owner = await newUser();
    const free = await newUser({ pro: false });
    const job = { title: "Developer", company: "Acme", url: "https://example.test/job" };

    assert.equal((await call("POST", "/applications/track", free.token, { job })).status, 403);
    assert.equal((await call("POST", "/applications/track", owner.token, { job: { title: "x", url: "javascript:alert(1)" } })).status, 400);

    const saved = (await call("POST", "/applications/track", owner.token, { job, status: "saved", coverLetter: "Hello" })).body.item;
    const applied = (await call("POST", "/applications/track", owner.token, { job, status: "applied" })).body.item;
    assert.equal(applied.id, saved.id);
    assert.equal(applied.coverLetter, "Hello");
    const moved = (await call("PATCH", `/applications/${saved.id}/status`, owner.token, { status: "interview" })).body.item;
    assert.equal(moved.appliedAt, applied.appliedAt);
  });
});

describe("password reset", () => {
  it("changes the password once and ends old sessions", async () => {
    const user = await newUser();
    const unknown = await call("POST", "/auth/forgot-password", null, { email: "nobody@example.test" });
    const known = await call("POST", "/auth/forgot-password", null, { email: user.email });
    assert.deepEqual(known.body, unknown.body);

    await new Promise((resolve) => setTimeout(resolve, 500));
    const token = output.match(/reset-password\?token=([a-f0-9]{64})/)?.[1];
    assert.ok(token, "development server prints the reset link");

    const connection = await mongoose.createConnection(DB).asPromise();
    const stored = await connection.collection("users").findOne({ email: user.email });
    assert.equal(stored.passwordResetHash, createHash("sha256").update(token).digest("hex"));
    assert.ok(!JSON.stringify(stored).includes(token));
    await connection.close();

    assert.equal((await call("POST", "/auth/reset-password", null, { token, password: "weak" })).status, 400);
    await new Promise((resolve) => setTimeout(resolve, 1100));
    const next = `Next-${randomBytes(8).toString("hex")}7B`;
    assert.equal((await call("POST", "/auth/reset-password", null, { token, password: next })).status, 200);
    assert.equal((await call("POST", "/auth/reset-password", null, { token, password: next })).status, 400);
    assert.equal((await call("GET", "/resumes", user.token)).status, 401);
    assert.equal((await call("POST", "/auth/login", null, { email: user.email, password: PASSWORD })).status, 401);
    const fresh = await call("POST", "/auth/login", null, { email: user.email, password: next });
    assert.equal(fresh.status, 200);
    assert.equal((await call("GET", "/resumes", fresh.body.token)).status, 200);
  });
});

describe("resume tools without an AI key", () => {
  it("score, and say clearly that AI rewriting is unavailable", async () => {
    const user = await newUser();
    const text = "Developer with React and Node.js experience building dashboards.";
    const score = await call("POST", "/resume/score", user.token, { resumeText: text, jobDescriptionText: "We need experience with React and GraphQL." });
    assert.ok(score.body.missing_keywords.includes("graphql"));
    assert.ok(!score.body.missing_keywords.includes("need"));
    assert.equal((await call("POST", "/resume/enhance", user.token, { text })).status, 503);
    assert.equal((await call("POST", "/resume/enhance", user.token, { text: "short" })).status, 400);
  });
});
