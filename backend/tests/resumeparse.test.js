/* Reading a resume without AI. No network or database. */
import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { joinTextItems } from "../utils/pdfText.js";
import { parseResumeText } from "../utils/resumeBasicParser.js";

const bulleted = `Riya Verma
React Developer
Noida, India   riya.verma@example.com   +91 98765 43210   linkedin.com/in/riya-verma
SUMMARY
React developer who builds dashboards.
WORK EXPERIENCE
Full Stack Developer
Demo Co | Noida | India   May 2024 - Present
• Built REST APIs used by many customers every day.
• Improved page speed.
Frontend Developer
Sample Labs | Remote   Jan 2022 - Apr 2024
• Delivered responsive screens.
EDUCATION
Bachelor's Degree in Computer Science
Demo University | Shimla   2018 - 2022
TECHNICAL SKILLS
Frontend: React, HTML, CSS
Cloud: AWS (EC2, S3), Docker
PROJECTS
Job Tracker | Web App | 2025
• Tracks applications.
CERTIFICATIONS
AWS Cloud Practitioner | Amazon | 2024
LANGUAGES
English, Hindi`;

/* The layout of many PDFs: no bullet marks, dates on their own line and wrapped sentences. */
const plain = `A
Contact
Email
sam.lee@example.com
Experience
May 2023 - Present
Demo Co | Pune | India
Software Engineer
Built the billing screens used by the
whole company. Reduced load time.
Education
2018 - 2022
Bachelor's Degree in
Computer Science
Demo Institute of Technology
Expertise
React
Sam Lee`;

describe("reading a resume without AI", () => {
  it("fills each builder field separately", () => {
    const r = parseResumeText(bulleted);
    assert.deepEqual(
      [r.header.fullName, r.header.email, r.header.phone, r.header.location, r.header.headline],
      ["Riya Verma", "riya.verma@example.com", "+91 98765 43210", "Noida, India", "React Developer"]
    );
    assert.equal(r.header.linkedin, "https://linkedin.com/in/riya-verma");
    assert.deepEqual(r.experience.slice(0, 2).map((e) => [e.jobTitle, e.employer, e.city, e.startDate, e.endDate, e.currentlyWorking]), [
      ["Full Stack Developer", "Demo Co", "Noida", "May 2024", "", true],
      ["Frontend Developer", "Sample Labs", "Remote", "Jan 2022", "Apr 2024", false]
    ]);
    assert.equal(r.experience[0].bullets.split("\n").length, 2);
    assert.deepEqual([r.education[0].degree, r.education[0].fieldOfStudy, r.education[0].institution, r.education[0].endDate], ["Bachelor's Degree", "Computer Science", "Demo University", "2022"]);
    assert.equal(r.skills.primarySkills, "React, HTML, CSS, AWS (EC2, S3), Docker");
    assert.equal(r.projects[0], "Job Tracker | Web App | 2025 | Tracks applications.");
    assert.deepEqual(r.certifications, ["AWS Cloud Practitioner | Amazon | 2024"]);
    assert.deepEqual(r.languages, ["English", "Hindi"]);
    assert.deepEqual(r.atsSuggestions, []);
  });

  it("copes with dates on their own line and no bullet marks", () => {
    const r = parseResumeText(plain);
    assert.equal(r.header.fullName, "Sam Lee");
    assert.deepEqual([r.experience[0].jobTitle, r.experience[0].employer, r.experience[0].city], ["Software Engineer", "Demo Co", "Pune"]);
    assert.deepEqual(r.experience[0].bullets.split("\n"), ["Built the billing screens used by the whole company.", "Reduced load time."]);
    assert.deepEqual([r.education[0].degree, r.education[0].fieldOfStudy, r.education[0].startDate], ["Bachelor's Degree", "Computer Science", "2018"]);
  });

  it("says what it could not find", () => {
    assert.match(parseResumeText("Just a short note with nothing else in it at all.").atsSuggestions[0], /Could not find/);
  });

  it("keeps the space between pieces of a PDF line", () => {
    const item = (str, x, y, width) => ({ str, width, transform: [10, 0, 0, 10, x, y] });
    assert.equal(joinTextItems([item("India", 0, 700, 25), item("May 2025", 200, 700, 45), item("Hello", 0, 680, 25), item("there", 28, 680, 25)]), "India   May 2025\nHello there");
  });
});

/* Design tools save text out of order: headings together, then titles, then dates. */
describe("a PDF stored in a scrambled order", () => {
  const item = (str, x, y, size = 8) => ({ str, width: str.length * size * 0.45, transform: [size, 0, 0, size, x, y] });
  const side = ["Contact", "Phone", "123-456-7890", "Email", "sam@example.com", "Address", "12 Any St, Any City", "Expertise", "Planning", "Branding"];
  const page = [
    item("Experience", 227, 669, 17),
    ...[638, 566, 494, 422].flatMap((y) => [item("Product Manager", 365, y, 10), item("Led the team through a large launch.", 365, y - 15)]),
    ...[638, 566, 494, 422].flatMap((y, n) => [item(`${2022 - n * 2} - ${2024 - n * 2}`, 227, y), item(`${["Alpha", "Beta", "Gamma", "Delta"][n]} Works`, 227, y - 15)]),
    ...side.map((str, i) => item(str, 36, 669 - i * 25)),
    item("Sam Lee", 227, 760, 32)
  ];

  it("is read column by column, with the name first", () => {
    const text = joinTextItems(page);
    assert.equal(text.split("\n")[0], "Sam Lee");
    const r = parseResumeText(text);
    assert.deepEqual([r.header.fullName, r.header.location], ["Sam Lee", "12 Any St, Any City"]);
    assert.deepEqual(r.experience.slice(0, 2).map((e) => [e.jobTitle, e.employer, e.startDate]), [["Product Manager", "Alpha Works", "2022"], ["Product Manager", "Beta Works", "2020"]]);
    assert.equal(r.experience.length, 4);
    assert.equal(r.skills.primarySkills, "Planning, Branding");
  });
});
