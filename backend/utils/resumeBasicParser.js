/*
 * Reads resume text into the builder's fields without AI. It works from section headings,
 * dates and bullets, so unusual layouts may still need correcting by hand.
 */

const HEADINGS = {
  header: /^(contact|contact (details|info|information))$/,
  summary: /^(professional |career |executive )?(summary|profile|profile summary|objective)$|^about( me)?$/,
  experience: /^(work |professional |relevant |employment )?(experience|history)$|^employment$|^internships?( experience)?$|^work$/,
  education: /^(education|academics?|academic (background|details|qualifications?)|educational qualifications?|qualifications?)$/,
  skills: /^(technical |key |core |primary |professional )?(skills|competencies|expertise?|expertis)( and (tools|technologies))?$|^technologies$|^tools$/,
  projects: /^(key |personal |academic |selected )?projects?$/,
  certifications: /^(certifications?|certificates?|licenses?|courses?)( and (licenses?|certifications?|courses?|training))?$|^training$/,
  languages: /^languages?( known)?$/,
  other: /^(social links|links|online profiles|achievements?|awards?|honou?rs?|interests?|hobbies|references?|publications?|volunteer(ing| experience)?|activities|declaration|personal (details|information)|strengths)$/
};

const MONTH = "(?:jan|feb|mar|apr|may|jun|jul|aug|sep|sept|oct|nov|dec)[a-z]*\\.?";
const POINT = `(?:${MONTH}\\s*'?|\\d{1,2}[/.])?\\s*(?:19|20)\\d{2}`;
const RANGE = new RegExp(`(${POINT})\\s*(?:-|–|—|to)\\s*(${POINT}|present|current|now|till date|ongoing)`, "i");
const SINGLE = new RegExp(`(${POINT})`, "i");
const BULLET = /^\s*(?:[•▪●◦‣∙·]|[-*–]\s|\d{1,2}[.)]\s)\s*/;
const EMAIL = /[\w.+-]+@[\w-]+(?:\.[\w-]+)*\.[a-z]{2,}/i;
const PHONE = /(?:\+\d{1,3}[\s-]?)?(?:\(?\d{2,5}\)?[\s-]?)?\d{3,5}[\s-]?\d{4,5}/;
const URL = /(?:https?:\/\/)?(?:www\.)?[\w-]+(?:\.[\w-]+)*\.(?:com|in|io|dev|org|net|me|app)(?:\/[^\s|,]*)?/gi;
const TITLE_WORD = /\b(developer|engineer|manager|executive|analyst|designer|recruiter|specialist|consultant|associate|lead|intern|officer|administrator|architect|accountant|coordinator|tester|scientist|representative|trainer|writer|head|director|assistant|trainee|freelancer)\b/i;
const SCHOOL_WORD = /\b(university|institute|college|school|academy|vidyalaya|polytechnic|iit|nit)\b/i;
const DEGREE_WORD = /\b(bachelor|master|b\.?\s?tech|m\.?\s?tech|b\.e\b|bca|mca|mba|b\.?\s?sc|m\.?\s?sc|b\.?\s?com|m\.?\s?com|bba|b\.a\b|m\.a\b|ph\.?d|diploma|pgdm|intermediate|matriculation|high school|senior secondary|secondary|class (x|xii|10|12)|1[02]th)/i;

const tidy = (value) => String(value || "").replace(/\s+/g, " ").replace(/^[\s|,•·–—-]+|[\s|,•·–—-]+$/g, "").trim();
const pieces = (line) => line.split(/\s*[|•·]\s*|\s{3,}|\s+[–—]\s+|\s+-\s+/).map(tidy).filter(Boolean);

function headingOf(line) {
  let bare = line.replace(/^[#*\s]+/, "").trim();
  // "S K I L L S" is a letter-spaced heading.
  if (/^(?:[A-Z]\s){3,}[A-Z]$/.test(bare)) bare = bare.replace(/\s/g, "");
  const [label, ...rest] = bare.split(":");
  if (label.length > 45 || BULLET.test(line)) return null;
  const key = label.toLowerCase().replace(/&/g, "and").replace(/[^a-z ]/g, " ").replace(/\s+/g, " ").trim();
  const name = Object.keys(HEADINGS).find((section) => HEADINGS[section].test(key));
  return name ? { name, rest: rest.join(":").trim() } : null;
}

/* Cleans up how PDFs break lines before anything is read from them. */
function prepareLines(text) {
  const lines = [];
  for (const raw of String(text || "").split(/\r?\n/)) {
    let line = raw.trim();
    if (!line || /\bresume\b.*\b\d+\s*\/\s*\d+$/i.test(line)) continue; // page footers
    // A bullet in front of a dated heading is only a timeline marker.
    if (BULLET.test(line) && RANGE.test(line) && line.length < 90) line = line.replace(BULLET, "");
    const previous = lines[lines.length - 1];
    // "Bachelor's Degree in" or "Developer |" continues on the next line.
    if (previous && previous.length < 90 && /(\||,|&|\bin|\bof|\band)$/.test(previous) && !headingOf(line)) lines[lines.length - 1] = `${previous} ${line}`;
    else lines.push(line);
  }
  return lines;
}

/* The person's name, preferring a short line that agrees with the email address. */
function findName(lines, email) {
  const mailbox = email.split("@")[0].toLowerCase().replace(/[^a-z]/g, "");
  const nameLike = (line) =>
    /^[A-Za-z][A-Za-z .'-]{2,49}$/.test(line) && line.split(/\s+/).length <= 5 && !headingOf(line) && !TITLE_WORD.test(line) &&
    !/^(resume|curriculum vitae|cv|phone|email|address|linkedin|portfolio|github)$/i.test(line) && !/^[A-Z]{1,3}$/.test(line);
  const agrees = (line) => line.toLowerCase().split(/[^a-z]+/).some((word) => word.length > 2 && mailbox.includes(word));
  const index = mailbox ? lines.findIndex((line) => nameLike(pieces(line)[0] || "") && agrees(pieces(line)[0])) : -1;
  if (index < 0) return { name: "", index };
  const first = pieces(lines[index])[0];
  const next = lines[index + 1] || "";
  // First and last name set on two lines.
  const name = !first.includes(" ") && nameLike(next) && !next.includes(" ") && agrees(next) ? `${first} ${next}` : first;
  // The other half of the name may start the line above, beside something else.
  const above = (lines[index - 1] || "").split(/\s+/)[0];
  if (!name.includes(" ") && /^[A-Z][a-z]+$/.test(above) && mailbox.includes(above.toLowerCase())) return { name: `${above} ${name}`, index };
  return { name, index };
}

function splitSections(lines, nameIndex) {
  const sections = { header: [] };
  let current = "header";
  lines.forEach((line, index) => {
    const heading = headingOf(line);
    // "Languages: Java, Python" inside Skills is a skill group, not the spoken-languages section.
    if (heading && !(current === "skills" && heading.rest)) {
      current = heading.name;
      sections[current] ||= [];
      if (heading.rest) sections[current].push(heading.rest);
      return;
    }
    // In two-column layouts the name can follow a side column; what comes after it is header text again.
    if (index === nameIndex) current = "header";
    sections[current].push(line);
  });
  return sections;
}

function readHeader(lines, text, foundName) {
  const email = (lines.join("\n").match(EMAIL) || text.match(EMAIL) || [""])[0];
  const withoutEmail = (value) => value.replace(new RegExp(EMAIL.source, "gi"), " ");
  const phone = tidy((withoutEmail(lines.join("\n")).match(PHONE) || withoutEmail(text).match(PHONE) || [""])[0]);

  const links = (withoutEmail(text).match(URL) || []).filter((link) => /\/|^https?:|^www\./i.test(link));
  const withProtocol = (link) => (link ? (/^https?:/i.test(link) ? link : `https://${link}`) : "");
  const linkedin = withProtocol(links.find((link) => /linkedin\.com/i.test(link)));
  const github = withProtocol(links.find((link) => /github\.com/i.test(link)));
  const portfolio = withProtocol(links.find((link) => !/linkedin\.com|github\.com/i.test(link)));

  const isContact = (value) => EMAIL.test(value) || /\d{5}/.test(value) || /linkedin|github|https?:|www\./i.test(value);
  const parts = lines.flatMap(pieces).map((part) => tidy(part.replace(/^(email|e-mail|phone|mobile|contact|address|location)\s*:\s*/i, "")));
  const fullName = foundName || parts.find((part) => !isContact(part) && !/\d/.test(part) && part.split(" ").length <= 6 && part.length > 3 && part.length <= 50 && !/^(resume|curriculum vitae|cv)$/i.test(part)) || "";
  const place = parts.find(
    (part) =>
      part !== fullName && !isContact(part) && !TITLE_WORD.test(part) && part.length <= 60 &&
      (/\b(delhi|noida|gurugram|gurgaon|mumbai|pune|bangalore|bengaluru|hyderabad|chennai|kolkata|jaipur|chandigarh|ahmedabad|indore|lucknow|shimla|india|remote)\b/i.test(part) || /^[A-Za-z .]+,\s*[A-Za-z .]+$/.test(part))
  ) || "";
  // "Address" printed as a label, with the address on the same line or under it.
  const label = lines.findIndex((line) => /^(address|location)\b\s*:?/i.test(line));
  const labelled = label < 0 ? "" : tidy(lines[label].replace(/^(address|location)\b\s*:?/i, "")) || lines[label + 1] || "";
  const nameLine = lines.findIndex((line) => line.includes(fullName));
  const headlineLine = fullName ? lines.slice(nameLine + 1).find((line) => !isContact(line) && line !== place && TITLE_WORD.test(line) && line.length <= 90) : "";

  return {
    fullName, email, phone, location: isContact(labelled) && !/,/.test(labelled) ? place : labelled || place,
    headline: tidy(headlineLine || ""),
    linkedin, github, portfolio, photo: ""
  };
}

const looksLikeTitle = (line) => Boolean(line) && !BULLET.test(line) && !RANGE.test(line) && line.length <= 70 && !/[.;]$/.test(line) && !/^[a-z(]/.test(line);

/* Description lines as bullets. Without bullet marks, each sentence becomes one. */
function toBullets(lines) {
  if (!lines.some((line) => BULLET.test(line))) {
    return tidy(lines.join(" ")).split(/(?<=[.!?])\s+(?=[A-Z])/).map(tidy).filter(Boolean);
  }
  const bullets = [];
  for (const line of lines) {
    if (BULLET.test(line) || !bullets.length) bullets.push(tidy(line.replace(BULLET, "")));
    else bullets[bullets.length - 1] = tidy(`${bullets[bullets.length - 1]} ${line}`);
  }
  return bullets.filter(Boolean);
}

/* Entries found by their date ranges: the title lines sit just above or just below the dates. */
function datedEntries(lines) {
  const dated = lines.map((line, index) => (!BULLET.test(line) && RANGE.test(line) ? index : -1)).filter((index) => index >= 0);
  const entries = [];
  let taken = 0;
  for (const at of dated) {
    const range = lines[at].match(RANGE);
    const rest = tidy(lines[at].replace(RANGE, "").replace(/\(\s*\)/, ""));
    const above = [];
    for (let i = at - 1; i >= taken && above.length < (rest ? 1 : 2) && looksLikeTitle(lines[i]); i -= 1) above.unshift(lines[i]);
    const head = [...above, ...(rest ? [rest] : [])];
    let next = at + 1;
    // Dates first, or a place or employer printed under them.
    const wanted = above.length ? 1 : 2;
    for (let added = 0; added < (head.length >= 2 && !/^[^.]{2,30},\s*[A-Za-z ]+$/.test(lines[next] || "") ? 0 : wanted) && looksLikeTitle(lines[next] || "") && (lines[next] || "").length <= 60; added += 1) {
      head.push(lines[next]);
      next += 1;
    }
    entries.push({ head, start: tidy(range[1]), end: tidy(range[2]), from: at - above.length, body: next });
    taken = next;
  }
  return entries.map((entry, index) => ({ ...entry, bullets: toBullets(lines.slice(entry.body, entries[index + 1]?.from ?? lines.length)) }));
}

/* Sections without date ranges: a few heading lines, then bullets or sentences. */
function undatedEntries(lines, startsNew) {
  const entries = [];
  let entry = null;
  for (const line of lines) {
    const bullet = BULLET.test(line);
    const prose = !bullet && (line.length > 90 || /[.]$/.test(line) || /^[a-z(]/.test(line));
    if (!entry || (!bullet && !prose && (entry.body.length || startsNew(line, entry)))) {
      entry = { head: [], start: "", end: "", body: [] };
      entries.push(entry);
    }
    if (bullet || (prose && entry.head.length)) entry.body.push(line);
    else entry.head.push(line);
  }
  return entries.map((item) => ({ ...item, bullets: toBullets(item.body) }));
}

const readEntries = (lines, startsNew) => (lines.some((line) => !BULLET.test(line) && RANGE.test(line)) ? datedEntries(lines) : undatedEntries(lines, startsNew));

function readExperience(lines) {
  return readEntries(lines, (_line, entry) => entry.head.length >= 3).map((entry) => {
    const parts = entry.head.flatMap(pieces);
    const at = parts[0]?.match(/^(.+?)\s+(?:at|@)\s+(.+)$/i) || (TITLE_WORD.test(parts[0]?.split(",")[0] || "") && parts[0].match(/^([^,]+),\s*(.+)$/));
    if (at) parts.splice(0, 1, at[1], at[2]);
    // The part that names a role is the title, wherever it stands ("Google" above "Software Engineer").
    const role = TITLE_WORD.test(parts[0] || "") ? 0 : parts.findIndex((part) => TITLE_WORD.test(part) && !/projects?\b/i.test(part));
    if (role > 0) parts.unshift(...parts.splice(role, 1));
    const [jobTitle = "", employer = "", ...rest] = parts;
    const place = rest.flatMap((part) => part.split(",")).map(tidy).filter(Boolean);
    const current = /present|current|now|till date|ongoing/i.test(entry.end);
    return {
      jobTitle, employer,
      city: place[0] || "", country: place.slice(1).join(", "),
      startDate: entry.start, endDate: current ? "" : entry.end, currentlyWorking: current,
      bullets: entry.bullets.join("\n")
    };
  });
}

function readEducation(lines) {
  const entries = readEntries(lines, (line, entry) => DEGREE_WORD.test(line) && entry.head.some((item) => DEGREE_WORD.test(item)));
  return entries.map((entry) => {
    const parts = entry.head.flatMap(pieces);
    let year = "";
    const rest = parts.filter((part) => {
      const only = part.match(SINGLE);
      if (only && tidy(part.replace(SINGLE, "")).length <= 2) {
        year = tidy(only[1]);
        return false;
      }
      return true;
    });
    const take = (test) => {
      const index = rest.findIndex(test);
      return index < 0 ? "" : rest.splice(index, 1)[0];
    };
    const degreeLine = take((part) => DEGREE_WORD.test(part) && !SCHOOL_WORD.test(part.replace(/high school|senior secondary school/i, "")));
    const institution = take((part) => SCHOOL_WORD.test(part)) || rest.shift() || "";
    const [, degree = degreeLine, field = ""] = degreeLine.match(/^(.+?)\s+in\s+(.+)$/i) || [];
    const place = rest.flatMap((part) => part.split(",")).map(tidy).filter((part) => part && !/\d/.test(part));
    const extra = rest.filter((part) => /\d/.test(part)); // marks such as "CGPA 8.2"
    const current = /present|current|ongoing/i.test(entry.end);
    return {
      degree: tidy(degree), fieldOfStudy: tidy(field), institution,
      city: place[0] || "", country: place.slice(1).join(", "),
      startDate: entry.start, endDate: current ? "" : entry.end || year, currentlyStudying: current,
      details: [...extra, ...entry.bullets].join("\n")
    };
  });
}

/* Splits on commas that are not inside brackets: "AWS (EC2, S3)" stays whole. */
const listItems = (lines) =>
  lines
    .map((line) => line.replace(BULLET, "").replace(/^[A-Za-z &/]{2,30}:\s*/, ""))
    .flatMap((line) => line.split(/[,;|•·](?![^()]*\))|\s{3,}/))
    .map(tidy)
    .filter(Boolean);

const unique = (list) => [...new Map(list.map((item) => [item.toLowerCase(), item])).values()];

/* The skills section, which some layouts also use for certificates, languages and links. */
function readSkills(lines) {
  const dashed = (lines.join(" ").match(/\s-\s/g) || []).length > 2;
  const chunks = dashed ? lines.join(" ").split(/\s+(?=(?:Skills|Certifications|Languages|Links):)/) : lines;
  const found = { skills: [], certifications: [], languages: [] };
  for (const chunk of chunks) {
    let group = /^certifications?:/i.test(chunk) ? "certifications" : /^languages:/i.test(chunk) && dashed ? "languages" : /^links:/i.test(chunk) ? "links" : "skills";
    const items = dashed ? chunk.replace(/^(Skills|Certifications|Languages|Links):\s*/i, "").split(/\s+-\s+/) : [chunk];
    for (const item of items) {
      const own = item.match(/^(certification|language):\s*(.+)$/i);
      const target = own ? `${own[1].toLowerCase()}s` : group;
      if (target === "links" || /(?:linkedin|github)\.com/i.test(item)) continue;
      found[target].push(...listItems([own ? own[2] : item]));
    }
  }
  return found;
}

function readProjects(lines) {
  return readEntries(lines, (_line, entry) => entry.head.length >= 2).map((entry) => {
    const [name = "", ...rest] = entry.head.flatMap((line) => line.split(/\s*\|\s*|\s{3,}/).map(tidy).filter(Boolean));
    const year = (entry.start ? `${entry.start} - ${entry.end}` : rest.find((part) => /^(19|20)\d{2}$/.test(part))) || "";
    const type = rest.find((part) => part !== year) || "";
    const description = [...rest.filter((part) => part !== year && part !== type), ...entry.bullets].join(" ");
    return name ? [name, type, year, description].join(" | ") : description;
  }).filter(Boolean);
}

export function parseResumeText(text) {
  const lines = prepareLines(text);
  const { name, index } = findName(lines, (String(text || "").match(EMAIL) || [""])[0]);
  const sections = splitSections(lines, index);
  const header = readHeader(sections.header, String(text || ""), name);
  // Without a Summary heading, long sentences above the first section are the summary.
  const summary = tidy((sections.summary || sections.header.filter((line) => line.length > 60 && !EMAIL.test(line) && !TITLE_WORD.test(line.slice(0, 25)) || /[a-z] [a-z]+\.$/.test(line))).join(" "));

  const listed = readSkills(sections.skills || []);
  const result = {
    header,
    summary: { text: summary },
    experience: readExperience(sections.experience || []),
    education: readEducation(sections.education || []),
    skills: { primarySkills: unique(listed.skills.filter((item) => item.length <= 45)).join(", ") },
    certifications: unique([...(sections.certifications || []).map((line) => tidy(line.replace(BULLET, ""))).filter(Boolean), ...listed.certifications]),
    languages: unique([...listItems(sections.languages || []), ...listed.languages].filter((item) => item.length <= 40)),
    projects: readProjects(sections.projects || [])
  };

  const missing = [
    !header.fullName && "name", !header.email && "email", !header.phone && "phone number", !result.experience.length && "experience",
    !result.education.length && "education", !result.skills.primarySkills && "skills"
  ].filter(Boolean);
  result.atsSuggestions = missing.length
    ? [`Could not find: ${missing.join(", ")}. Use clear headings such as Experience, Education and Skills, or fill these in the builder.`]
    : [];
  return result;
}
