/*
 * Estimates how well a resume fits one job description. Rule based, no AI.
 * A part the job does not ask about (for example education) is not scored, and its
 * marks are shared among the other parts, so the total is always out of 100.
 */
import ApiError from "../utils/ApiError.js";
import { findSkills, removeSkills } from "../utils/skillTerms.js";

const WEIGHTS = {
  hard_skills: 40,
  keywords: 15,
  job_title: 10,
  experience_years: 10,
  achievements: 10,
  sections_and_format: 10,
  education: 5
};

const COMMON_WORDS = new Set(
  ("a an and are as at be by for from has he in is it its of on that the to was were will with or we you your our this their they them i me my us about above after again against all also am any because been before being below between both but can did do does doing down during each few further had have having here how if into just more most other over same should some such than then there these those through too under until very what when where which while who whom why " +
    "need needs needed looking hiring hire join required requirement requirements require requires experience experienced candidate candidates role job work working team company year years yrs plus good strong knowledge skill skills ability must etc preferred responsibilities responsibility opportunity position apply including include includes using use used new well within across per day days make help ensure provide based related relevant key excellent great nice minimum least level degree bachelor bachelors master masters graduate graduation education qualification description title location salary full time part").split(" ")
);

const TITLE_NOUNS = "developer|engineer|manager|executive|analyst|designer|recruiter|specialist|consultant|associate|lead|intern|officer|administrator|architect|accountant|coordinator|tester|scientist|representative|trainer|writer|strategist|partner|acquisition";
const TITLE_SKIP = new Set("a an the for of to as and or we are is looking hiring hire need needs needed seeking join our your this role position job title senior junior sr jr mid experienced fresher immediate urgent opening new".split(" "));

const ACTION_VERBS = "achieved analyzed automated built closed coordinated created cut delivered designed developed drove generated grew handled hired implemented improved increased launched led managed negotiated optimized organized recruited reduced resolved saved scaled sold sourced streamlined trained".split(" ");

const EDUCATION_LEVELS = [
  [4, /\b(ph\.?d|doctorate)\b/i],
  [3, /\b(master'?s?|mba|m\.?tech|mca|m\.?sc|m\.com|post[- ]?graduat\w*|pgdm)\b/i],
  [2, /\b(bachelor'?s?|b\.?tech|b\.e\b|bca|b\.?sc|b\.com|bba|undergraduate|graduate|graduation)/i],
  [1, /\b(diploma)\b/i]
];

const SECTION_NAMES = {
  summary: /^(professional\s+|career\s+)?(summary|profile|objective|about me)\b/i,
  experience: /^(work\s+|professional\s+|relevant\s+)?(experience|employment|work history|internships?)\b/i,
  projects: /^(key\s+|personal\s+|academic\s+)?projects?\b/i,
  education: /^(education|academics?|qualifications?)\b/i,
  skills: /^(technical\s+|key\s+|core\s+|primary\s+)?(skills|competencies)\b/i,
  other: /^(certifications?|achievements?|awards?|languages?|interests?|hobbies|references?|publications?|volunteer\w*)\b/i
};

const MONTHS = ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"];

const clamp = (value, min, max) => Math.max(min, Math.min(max, value));

function words(text) {
  return String(text || "")
    .toLowerCase()
    .replace(/[^a-z\s]/g, " ")
    .split(/\s+/)
    .filter((word) => word.length > 2);
}

/* "managing", "managed" and "manages" count as the same word. */
const stem = (word) => word.replace(/(ing|ed|es|s)$/, "").replace(/e$/, "") || word;

/* Splits a resume at its headings. Text before the first heading is the contact header. */
function readSections(resumeText) {
  const sections = { header: [] };
  let current = "header";
  for (const raw of String(resumeText || "").split(/\r?\n/)) {
    const line = raw.trim();
    if (!line) continue;
    const bare = line.replace(/^[#*\s]+/, "");
    const heading = bare.length <= 45 && Object.keys(SECTION_NAMES).find((name) => SECTION_NAMES[name].test(bare));
    if (heading) {
      current = heading;
      sections[current] ||= [];
      // "Skills: React, Node" keeps its content on the heading line.
      const rest = bare.split(":").slice(1).join(":").trim();
      if (rest) sections[current].push(rest);
      continue;
    }
    sections[current].push(line);
  }
  return sections;
}

/* Skills the job asks for, with "nice to have" ones counting half. */
function jobSkills(jobText) {
  const weights = new Map();
  let optionalBlock = false;
  for (const part of jobText.split(/\r?\n|(?<=[.;!?])\s+/)) {
    const line = part.trim();
    if (!line) continue;
    const optional = /\b(preferred|nice to have|good to have|a plus|bonus|desirable|advantage)\b/i.test(line);
    if (line.length <= 40 && optional) optionalBlock = true;
    else if (line.length <= 40 && /\b(requirements?|required|must have|responsibilities|qualifications)\b/i.test(line)) optionalBlock = false;
    const weight = optional || optionalBlock ? 0.5 : 1;
    for (const skill of findSkills(line)) weights.set(skill, Math.max(weight, weights.get(skill) || 0));
  }
  return weights;
}

/* The first "<one or two words> <role word>" in the job description, for example "react developer". */
function findJobTitle(jobText) {
  const noun = new RegExp(`^(${TITLE_NOUNS})$`);
  for (const line of jobText.toLowerCase().split(/\r?\n|[.;:!?,|()]/)) {
    const tokens = line.replace(/[^a-z0-9+#./\s-]/g, " ").split(/\s+/).filter(Boolean);
    for (let i = 0; i < tokens.length; i += 1) {
      if (!noun.test(tokens[i])) continue;
      let end = i;
      while (noun.test(tokens[end + 1] || "")) end += 1; // "talent acquisition specialist"
      let start = i;
      while (start > 0 && i - start < 2 && !TITLE_SKIP.has(tokens[start - 1]) && !/^\d/.test(tokens[start - 1])) start -= 1;
      if (start === end) {
        i = end;
        continue; // a lone "lead" or "manager" is too vague to score
      }
      return tokens.slice(start, end + 1);
    }
  }
  return null;
}

function titleMatch(title, resumeText) {
  const normalize = (text) => text.toLowerCase().replace(/\b(react|node|vue|next)\.?js\b/g, "$1").replace(/\bengineer\b/g, "developer").replace(/\s+/g, " ");
  const resume = normalize(resumeText);
  const parts = title.map((word) => normalize(word));
  const has = (word) => new RegExp(`(?<![a-z0-9])${word.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}(?![a-z0-9])`).test(resume);
  if (resume.includes(parts.join(" "))) return 1;
  const share = parts.filter(has).length / parts.length;
  return share === 1 ? 0.7 : share * 0.5;
}

function requiredYears(jobText) {
  for (const sentence of jobText.split(/\r?\n|(?<=[.;!?])\s+/)) {
    const match = sentence.match(/\b(\d{1,2})\s*(?:\+|(?:-|–|to)\s*\d{1,2}\s*\+?)?\s*(?:years?|yrs?)\b/i);
    if (match && /experience|exp\b|\+/i.test(sentence) && Number(match[1]) > 0 && Number(match[1]) <= 30) return Number(match[1]);
  }
  return 0;
}

/* Years from a stated "5+ years of experience", or else from the date ranges, without counting overlaps twice. */
function resumeYears(resumeText, sections) {
  const stated = resumeText.match(/\b(\d{1,2}(?:\.\d)?)\s*\+?\s*(?:years?|yrs?)(?:\s+of)?(?:\s+\w+){0,3}?\s+experience/i);
  const source = sections.experience ? sections.experience.join("\n") : Object.entries(sections).filter(([name]) => name !== "education").flatMap(([, lines]) => lines).join("\n");
  const date = String.raw`(?:(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\.?\s*|(\d{1,2})[/.])?((?:19|20)\d{2})`;
  const ranges = new RegExp(`${date}\\s*(?:-|–|—|to)\\s*(?:${date}|(present|current|now|till date))`, "gi");
  const now = new Date();
  const month = (name, number, fallback) => (name ? MONTHS.indexOf(name.toLowerCase()) : number ? clamp(Number(number), 1, 12) - 1 : fallback);
  const spans = [...source.matchAll(ranges)]
    .map((m) => [
      Number(m[3]) * 12 + month(m[1], m[2], 0),
      m[7] ? now.getFullYear() * 12 + now.getMonth() : Number(m[6]) * 12 + month(m[4], m[5], 0)
    ])
    .filter(([from, to]) => to >= from)
    .sort((a, b) => a[0] - b[0]);
  let months = 0;
  let reached = 0;
  for (const [from, to] of spans) {
    months += Math.max(0, to - Math.max(from, reached));
    reached = Math.max(reached, to);
  }
  return Math.max(stated ? Number(stated[1]) : 0, months / 12);
}

const educationLevels = (text) => EDUCATION_LEVELS.filter(([, pattern]) => pattern.test(text)).map(([level]) => level);

function jobKeywords(jobText, title) {
  const frequency = new Map();
  const skip = new Set((title || []).map(stem));
  for (const word of words(removeSkills(jobText))) {
    if (COMMON_WORDS.has(word) || skip.has(stem(word))) continue;
    const key = stem(word);
    const entry = frequency.get(key) || { word, count: 0 };
    entry.count += 1;
    frequency.set(key, entry);
  }
  return [...frequency.entries()].sort((a, b) => b[1].count - a[1].count).slice(0, 20).map(([key, { word }]) => ({ key, word }));
}

/* Measurable results and action words, read from the work and project lines only. */
function achievements(sections) {
  const work = [...(sections.experience || []), ...(sections.projects || [])];
  const lines = work.length
    ? work
    : Object.entries(sections).filter(([name]) => !["header", "education"].includes(name)).flatMap(([, list]) => list);
  const withNumber = lines.filter((line) =>
    /\d/.test(
      line
        .replace(/\S+@\S+/g, " ")
        .replace(/\+?\d[\d\s()-]{8,}\d/g, " ") // phone numbers
        .replace(/\b(?:19|20)\d{2}\b/g, " ") // years
    )
  ).length;
  const text = lines.join(" ").toLowerCase();
  const verbs = ACTION_VERBS.filter((verb) => new RegExp(`\\b${verb}\\b`).test(text)).length;
  return clamp(withNumber / 4, 0, 1) * 0.7 + clamp(verbs / 5, 0, 1) * 0.3;
}

function sectionsAndFormat(resumeText, sections) {
  const problems = [];
  let points = 0;
  for (const name of ["summary", "experience", "skills", "education"]) {
    // Freshers often show projects instead of a job.
    if (sections[name] || (name === "experience" && sections.projects)) points += 1.5;
    else problems.push(`add a clear "${name[0].toUpperCase()}${name.slice(1)}" heading`);
  }
  if (/\S+@\S+\.\S+/.test(resumeText)) points += 1;
  else problems.push("add your email address");
  if (/\+?\d[\d\s()-]{8,}\d/.test(resumeText)) points += 1;
  else problems.push("add your phone number");
  if ((resumeText.match(/(^|\n)\s*[-*•▪●]/g) || []).length >= 3) points += 1;
  else problems.push("describe your work in bullet points");
  // A "name | email | phone" line is fine; real tables and tab columns are what parsers scramble.
  if (!/<table|(^|\n)\s*\|.*\|\s*(\n|$)|\S\t+\S.*\t+\S/i.test(resumeText)) points += 1;
  else problems.push("replace tables or side-by-side columns with a single column");
  return { ratio: points / 10, problems };
}

/* Shares the 100 marks between the parts that apply, in whole numbers that add up exactly. */
function shareMarks(names) {
  const total = names.reduce((sum, name) => sum + WEIGHTS[name], 0);
  const shares = names.map((name) => ({ name, exact: (WEIGHTS[name] * 100) / total }));
  let spare = 100 - shares.reduce((sum, item) => sum + Math.floor(item.exact), 0);
  const extra = new Set([...shares].sort((a, b) => (b.exact % 1) - (a.exact % 1)).slice(0, spare).map((item) => item.name));
  return Object.fromEntries(shares.map((item) => [item.name, Math.floor(item.exact) + (extra.has(item.name) ? 1 : 0)]));
}

export function scoreResumeAgainstJobDescription({ resumeText, jobDescriptionText }) {
  const resume = String(resumeText || "");
  const job = String(jobDescriptionText || "");
  if (!resume.trim() || !job.trim()) {
    throw new ApiError(400, "resumeText and jobDescriptionText are required");
  }

  const sections = readSections(resume);
  const ratios = {};
  const advice = {};

  const wanted = jobSkills(job);
  const held = findSkills(resume);
  const matchedSkills = [...wanted.keys()].filter((skill) => held.has(skill));
  const missingSkills = [...wanted.keys()].filter((skill) => !held.has(skill)).sort((a, b) => wanted.get(b) - wanted.get(a));
  if (wanted.size) {
    const sum = (list) => list.reduce((total, skill) => total + wanted.get(skill), 0);
    ratios.hard_skills = sum(matchedSkills) / sum([...wanted.keys()]);
    advice.hard_skills = `If you really have these skills, name them in Skills and in your experience bullets: ${missingSkills.slice(0, 6).join(", ")}.`;
  }

  const title = findJobTitle(job);
  const keywords = jobKeywords(job, title);
  const resumeStems = new Set(words(resume).map(stem));
  const missingWords = keywords.filter(({ key }) => !resumeStems.has(key)).map(({ word }) => word);
  if (keywords.length >= 3) {
    ratios.keywords = (keywords.length - missingWords.length) / keywords.length;
    advice.keywords = `Describe your work in the job's own words where it is true: ${missingWords.slice(0, 6).join(", ")}.`;
  }

  if (title) {
    ratios.job_title = titleMatch(title, resume);
    advice.job_title = `Use the job title "${title.join(" ")}" in your headline or summary if it describes you.`;
  }

  const needed = requiredYears(job);
  if (needed) {
    const have = resumeYears(resume, sections);
    ratios.experience_years = clamp(have / needed, 0, 1);
    advice.experience_years = have
      ? `The job asks for ${needed}+ years and your resume shows about ${Math.round(have * 10) / 10}. Make sure every role has start and end dates.`
      : `The job asks for ${needed}+ years. Add start and end dates to your roles so your experience can be counted.`;
  }

  ratios.achievements = achievements(sections);
  advice.achievements = "Add real numbers to your work bullets (people, money, time saved, percentage) and start them with action words.";

  const format = sectionsAndFormat(resume, sections);
  ratios.sections_and_format = format.ratio;
  advice.sections_and_format = `Fix the layout: ${format.problems.slice(0, 3).join(", ")}.`;

  const asked = educationLevels(job);
  if (asked.length) {
    const required = Math.min(...asked);
    const best = Math.max(0, ...educationLevels(sections.education ? sections.education.join("\n") : resume));
    ratios.education = best >= required ? 1 : best ? 0.5 : 0;
    advice.education = "The job asks for a qualification that your resume does not show. List your degree under Education.";
  }

  const names = Object.keys(WEIGHTS).filter((name) => name in ratios);
  const marks = shareMarks(names);
  const breakdown = Object.fromEntries(names.map((name) => [name, { score: Math.round(ratios[name] * marks[name]), max: marks[name] }]));

  const fixes = names
    .map((name) => ({ name, lost: breakdown[name].max - breakdown[name].score }))
    .filter((item) => item.lost > 0)
    .sort((a, b) => b.lost - a.lost)
    .slice(0, 3)
    .map((item) => advice[item.name]);

  return {
    total_score: names.reduce((sum, name) => sum + breakdown[name].score, 0),
    breakdown,
    not_checked: Object.keys(WEIGHTS).filter((name) => !(name in ratios)),
    matched_skills: matchedSkills,
    missing_skills: missingSkills,
    missing_keywords: [...missingSkills, ...missingWords].slice(0, 20),
    top_3_high_impact_fixes: fixes
  };
}
