/* The ATS estimate on sample resumes and job descriptions. No network or database. */
import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { scoreResumeAgainstJobDescription as score } from "../services/resumeScore.service.js";

const resume = `Riya Verma
React Developer
riya@example.com | +91 98765 43210 | Noida

Summary
React developer with experience building dashboards.

Experience
React Developer | Demo Co | Noida
Jan 2021 - Present
- Built REST APIs in Node.js used by 4000 users
- Improved page speed by 40%
- Led a team of 3 and delivered 12 releases
- Reduced bugs by 25% and automated testing

Education
B.Tech in Computer Science | Demo University
2016 - 2020

Skills
React, Node.js, MongoDB, MySQL, Git`;

const job = `We are hiring a React Developer.
Requirements: 3+ years of experience with React, Node.js, MongoDB and SQL. Bachelor's degree.
Build dashboards and REST APIs with our team.
Nice to have: Docker, AWS.`;

const run = (r, j) => score({ resumeText: r, jobDescriptionText: j });
const sumOf = (result, key) => Object.values(result.breakdown).reduce((sum, part) => sum + part[key], 0);

describe("ATS score", () => {
  it("rates a fitting resume highly, in whole numbers that add up to the total", () => {
    const result = run(resume, job);
    assert.ok(result.total_score >= 80, JSON.stringify(result));
    assert.equal(sumOf(result, "max"), 100);
    assert.equal(sumOf(result, "score"), result.total_score);
    assert.ok(Number.isInteger(result.total_score));
    assert.deepEqual(result.missing_skills, ["docker", "aws"]);
    assert.equal(result.breakdown.experience_years.score, result.breakdown.experience_years.max);
    assert.equal(result.breakdown.job_title.score, result.breakdown.job_title.max);
    assert.equal(result.breakdown.sections_and_format.score, result.breakdown.sections_and_format.max);
  });

  it("rates an unrelated job low", () => {
    const result = run(resume, "Hiring a Talent Acquisition Specialist with 8+ years experience in recruitment, sourcing, screening, onboarding and payroll. MBA required.");
    assert.ok(result.total_score < 45, JSON.stringify(result));
    assert.equal(result.breakdown.hard_skills.score, 0);
    assert.ok(result.missing_keywords.includes("talent acquisition"));
  });

  it("does not give skill marks for an unrelated tool", () => {
    assert.equal(run("I used git once.", "Talent acquisition recruiter for hiring and onboarding").breakdown.hard_skills.score, 0);
  });

  it("understands different spellings, and short names like AI and ML", () => {
    assert.deepEqual(run("NodeJS and ReactJS developer", "Need a Node.js and React developer").missing_skills, []);
    assert.deepEqual(run("React developer", "React AI ML engineer").missing_skills, ["ai", "ml"]);
    assert.deepEqual(run("I express interest and will excel at this", "Express.js and Excel needed").matched_skills, []);
  });

  it("skips what the job does not ask for", () => {
    const result = run(resume, "Looking for someone who knows React and MongoDB to build dashboards quickly.");
    assert.ok(result.not_checked.includes("education"));
    assert.ok(result.not_checked.includes("experience_years"));
    assert.equal(sumOf(result, "max"), 100);
  });

  it("accepts a contact line with pipes but not a table", () => {
    const full = (result) => result.breakdown.sections_and_format.score === result.breakdown.sections_and_format.max;
    assert.ok(full(run(resume, job)));
    assert.ok(!full(run(`${resume}\n| Skill | Level |\n| React | High |`, job)));
  });

  it("does not count phone numbers or years as achievements", () => {
    const plain = "Asha\nasha@example.com | +91 98765 43210\nExperience\nDeveloper | Demo Co\n2019 - 2023\n- Worked on screens";
    assert.equal(run(plain, job).breakdown.achievements.score, 0);
  });
});
