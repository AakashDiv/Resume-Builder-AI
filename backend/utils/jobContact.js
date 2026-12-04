/*
 * Reads what a job post itself says about applying by email. Nothing is looked up
 * elsewhere: an address is returned only when the employer wrote it in the post.
 */
const EMAIL = /[A-Za-z0-9][A-Za-z0-9._%+-]*@(?:[A-Za-z0-9-]+\.)+[A-Za-z]{2,}/g;
const NOT_FOR_APPLICATIONS = /^(no-?reply|do-?not-?reply|privacy|dpo|gdpr|legal|abuse|unsubscribe|security|accommodations?|accessibility|ada|eeo|compliance|fraud|press)([._+-]|$)/i;
const OTHER_PURPOSE = /accommodat|disabilit|privacy|data protection|fraud|scam|phishing/i;
const HIRING_ADDRESS = /(^hr)|([._+-]hr([._+-]|$))|career|job|recruit|talent|hiring|resume|apply/i;
const APPLY_WORDS = /\b(apply|applications?|resumes?|cvs?|send|share|e-?mail|mail|drop|forward|contact|interested candidates)\b/i;
const FREE_PROVIDERS = /@(gmail|yahoo|ymail|outlook|hotmail|live|rediffmail|protonmail|proton|icloud|aol)\.[a-z.]+$/i;
const PAYMENT = /\b(?:(?:registration|security|processing|training|joining|application|verification)\s+(?:fees?|deposit|charges?|amount)|refundable\s+(?:deposit|fees?|amount))\b/gi;
const NEGATION = /\b(no|not|never|without|don't|doesn't|free of|zero)\b/i;

/* The part of the same sentence that leads up to `index`. */
function leadingText(text, index) {
  return text.slice(Math.max(0, index - 150), index).split(/[.!?]\s/).pop();
}

function findEmail(text) {
  let fromContext = "";
  for (const match of text.matchAll(EMAIL)) {
    const email = match[0];
    const local = email.split("@")[0];
    const before = leadingText(text, match.index);
    if (NOT_FOR_APPLICATIONS.test(local) || OTHER_PURPOSE.test(before)) continue;
    if (HIRING_ADDRESS.test(local)) return email;
    if (!fromContext && APPLY_WORDS.test(before)) fromContext = email;
  }
  return fromContext;
}

const asksForPayment = (text) => [...text.matchAll(PAYMENT)].some((match) => !NEGATION.test(leadingText(text, match.index)));

export function readJobContact(description = "") {
  const text = String(description || "");
  const email = findEmail(text);
  return { email, freeEmail: FREE_PROVIDERS.test(email), asksPayment: asksForPayment(text) };
}
