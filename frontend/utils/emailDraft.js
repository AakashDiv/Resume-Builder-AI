const clean = (value) => String(value || "").trim();

/* A starting point the user edits. It claims nothing about their experience. */
export function buildEmailDraft(job = {}, header = {}) {
  const role = clean(job.title) || "the open role";
  const company = clean(job.company);
  const name = clean(header.fullName);
  const subject = `Application for ${role}${name ? ` - ${name}` : ""}`;
  const body = [
    "Hello,",
    "",
    `I am writing to apply for the ${role} position${company ? ` at ${company}` : ""}. I have attached my resume.`,
    "",
    "I would be glad to talk about how my experience fits the role.",
    "",
    "Regards,",
    name || "[Your name]",
    ...[header.phone, header.email].map(clean).filter(Boolean)
  ].join("\n");
  return { subject, body };
}

export const gmailLink = (to, { subject, body }) =>
  `https://mail.google.com/mail/?view=cm&fs=1&to=${encodeURIComponent(to)}&su=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;

export const mailtoLink = (to, { subject, body }) =>
  `mailto:${encodeURIComponent(to).replace("%40", "@")}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body.replace(/\n/g, "\r\n"))}`;
