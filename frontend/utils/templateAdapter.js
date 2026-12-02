/*
 * Some template designs have no slot for certain fields. Instead of silently
 * dropping what the user typed, fold it into a slot the design does have.
 */
import { extractPlainText, getAdditionalSections, hasText, splitBullets } from "../components/ResumePdf/common/previewUtils.js";

const ats = (n) => `ats-friendly-resume-${n}`;
const modern = [1, 2, 3, 4, 5].map((n) => `modern-professional-${n}`);
const set = (...ids) => new Set(ids.flat());

const MISSING = {
  linkedin: set(ats(1), ats(3), modern, "white-black-modern-minimalist", "creative-1", "creative-2"),
  github: set([1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map(ats), modern, "black-white-minimalist", "white-black-modern-minimalist", "professional-cv", "creative-1", "creative-2"),
  portfolio: set(ats(2), ats(3), "modern-professional-5", "creative-1"),
  workPlace: set(ats(3), ats(5), ats(6), modern, "creative-1"),
  workCountry: set("professional-cv"),
  schoolPlace: set(ats(3), ats(6), ats(8), ats(10), modern, "black-white-minimalist", "white-black-modern-minimalist", "professional-cv", "creative-1", "creative-2"),
  fieldOfStudy: set("creative-1", "creative-2"),
  educationDetails: set(ats(5), "black-white-minimalist", "white-black-modern-minimalist", "professional-cv", "creative-2"),
  references: set([2, 3, 4, 5, 6, 7, 8, 9, 10].map(ats), "creative-1")
};

const clean = (value) => extractPlainText(value).replace(/\s+/g, " ").trim();
const join = (values, separator = ", ") => values.map(clean).filter(Boolean).join(separator);

export function adaptForTemplate(data, templateId) {
  const needs = (key) => MISSING[key].has(templateId);
  const additional = data?.additional || {};
  const extra = [];

  const experience = (data?.experience || []).map((item) => {
    if (needs("workPlace")) {
      const place = join([item.city, item.country]);
      return place ? { ...item, employer: join([item.employer, place]), city: "", country: "" } : item;
    }
    if (needs("workCountry") && clean(item.country)) return { ...item, city: join([item.city, item.country]), country: "" };
    return item;
  });

  const notes = [];
  const education = (data?.education || []).map((item) => {
    const next = { ...item };
    if (needs("fieldOfStudy") && clean(item.fieldOfStudy)) {
      next.degree = join([item.degree, item.fieldOfStudy], " in ");
      next.fieldOfStudy = "";
    }
    if (needs("schoolPlace")) {
      const place = join([item.city, item.country]);
      if (place) Object.assign(next, { institution: join([item.institution, place]), city: "", country: "" });
    }
    if (needs("educationDetails")) {
      splitBullets(item.details).forEach((line) => notes.push(`${clean(item.institution) || clean(item.degree) || "Education"}: ${line}`));
      next.details = "";
    }
    return next;
  });
  if (notes.length) extra.push({ id: "education_notes", title: "Education Notes", items: notes });

  const links = ["linkedin", "github", "portfolio"].filter((key) => needs(key) && hasText(additional[key])).map((key) => clean(additional[key]));
  if (links.length) extra.push({ id: "online_profiles", title: "Online Profiles", items: links });

  const sections = getAdditionalSections(additional).map((section) => {
    if (!needs("references") || clean(section?.title).toLowerCase() !== "references") return section;
    return { ...section, title: "Referees", items: (section.items || []).map((item) => join(String(item).split("|"))) };
  });

  return { ...data, experience, education, additional: { ...additional, sections: [...sections, ...extra] } };
}
