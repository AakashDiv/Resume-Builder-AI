import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { applyTailoring, hasPlaceholder, toLines } from "../utils/applyTailoring.js";
import { resumeToText } from "../utils/resumeText.js";
import { adaptForTemplate } from "../utils/templateAdapter.js";
import { getTemplateColorDefaults, isColorSettingUsed } from "../utils/templateColors.js";

const data = {
  header: { fullName: "Test Person", email: "test@example.test" },
  summary: { text: "Old summary" },
  experience: [{ jobTitle: "Developer", employer: "Acme", city: "Noida", country: "India", bullets: "Old bullet" }],
  education: [{ degree: "BSc", fieldOfStudy: "CS", institution: "College", city: "Shimla", details: "" }],
  skills: { primarySkills: "React" },
  additional: { github: "github.com/test", sections: [{ title: "References", items: ["Asha | Lead | 123 | a@example.test"] }] }
};

describe("applyTailoring", () => {
  it("changes only what was accepted and leaves the original alone", () => {
    const copy = JSON.stringify(data);
    const next = applyTailoring(data, { summary: "New summary", bullets: { index: 0, lines: ["New bullet"], mode: "append" }, skills: ["react", "GraphQL"] });
    assert.equal(next.summary.text, "New summary");
    assert.equal(next.experience[0].bullets, "Old bullet\nNew bullet");
    assert.equal(next.skills.primarySkills, "React, GraphQL");
    assert.equal(JSON.stringify(data), copy);
  });

  it("spots unfilled blanks and trims bullet marks", () => {
    assert.equal(hasPlaceholder("Improved speed by {X%}"), true);
    assert.equal(hasPlaceholder("Improved speed by 40%"), false);
    assert.deepEqual(toLines("- one\n\n• two"), ["one", "two"]);
  });
});

describe("templates", () => {
  it("fold fields a design cannot show into ones it can", () => {
    const adapted = adaptForTemplate(data, "creative-1");
    assert.equal(adapted.experience[0].employer, "Acme, Noida, India");
    assert.equal(adapted.education[0].degree, "BSc in CS");
    assert.ok(JSON.stringify(adapted.additional.sections).includes("github.com/test"));
    assert.equal(adapted.additional.sections[0].title, "Referees");
    assert.equal(data.experience[0].employer, "Acme");
  });

  it("only offer colour settings that do something", () => {
    assert.equal(isColorSettingUsed("ats-friendly-resume-1", "sidebarBgColor"), false);
    assert.equal(isColorSettingUsed("ats-friendly-resume-7", "headerBgColor"), true);
    assert.equal(isColorSettingUsed("modern-professional-1", "sidebarBgColor"), true);
    assert.match(getTemplateColorDefaults({ id: "ats-friendly-resume-7" }).headerBgColor, /^#/);
  });
});

describe("resumeToText", () => {
  it("includes the sections that scoring reads", () => {
    const text = resumeToText(data);
    ["Test Person", "Summary", "Experience", "- Old bullet", "Skills", "React"].forEach((part) => assert.ok(text.includes(part), part));
  });
});
