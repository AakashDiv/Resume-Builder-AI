import {
  extractPlainText,
  formatDateRange,
  getAdditionalSections,
  getMeaningfulEducation,
  getMeaningfulExperience,
  hasText,
  splitBullets,
  splitByCommaOrLine
} from "../components/ResumePdf/common/previewUtils.js";

const clean = (value) => extractPlainText(value).replace(/\s+/g, " ").trim();
const join = (values, separator) => values.map(clean).filter(Boolean).join(separator);
const bullets = (value) => splitBullets(value || "").map((line) => `- ${clean(line)}`);

/* Builder data as the plain text that ATS scoring, tailoring and matching read. */
export function resumeToText(data) {
  const header = data?.header || {};
  const additional = data?.additional || {};
  const blocks = [
    [
      clean(header.fullName),
      clean(header.headline),
      join([header.email, header.phone, header.location], " | "),
      join([additional.linkedin, additional.github, additional.portfolio], " | ")
    ]
  ];
  const section = (title, lines) => {
    const content = lines.filter(Boolean);
    if (content.length) blocks.push([title, ...content]);
  };

  section("Summary", extractPlainText(data?.summary?.text).split("\n").map((line) => line.trim()));
  section("Experience", getMeaningfulExperience(data?.experience).flatMap((item) => [
    join([item.jobTitle, item.employer, join([item.city, item.country], ", ")], " | "),
    formatDateRange(item.startDate, item.endDate, item.currentlyWorking),
    ...bullets(item.bullets)
  ]));
  section("Education", getMeaningfulEducation(data?.education).flatMap((item) => [
    join([join([item.degree, item.fieldOfStudy], " in "), item.institution, join([item.city, item.country], ", ")], " | "),
    formatDateRange(item.startDate, item.endDate, item.currentlyStudying),
    ...bullets(item.details)
  ]));
  section("Skills", [splitByCommaOrLine(data?.skills?.primarySkills || "").join(", ")]);
  getAdditionalSections(additional).forEach((item) => {
    section(clean(item.title), (item.items || []).filter(hasText).map((entry) => `- ${join(String(entry).split("|"), " | ")}`));
  });

  return blocks.map((lines) => lines.filter(Boolean).join("\n")).filter(Boolean).join("\n\n").slice(0, 50000);
}
