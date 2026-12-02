import { splitBullets, splitByCommaOrLine } from "../components/ResumePdf/common/previewUtils.js";

/* Unfilled blanks such as {X%} must never reach a real resume. */
export function hasPlaceholder(text) {
  return /\{[^{}]*\}|\[(x|number|metric)[^\]]*\]/i.test(String(text || ""));
}

export function toLines(text) {
  return String(text || "")
    .split(/\r?\n/)
    .map((line) => line.trim().replace(/^[-*•]\s*/, ""))
    .filter(Boolean);
}

/*
 * Returns a copy of the builder data with only the changes the user accepted.
 * `changes`: { summary?, bullets?: { index, lines, mode: "replace" | "append" }, skills?: [] }
 */
export function applyTailoring(data, changes) {
  const next = structuredClone(data);

  if (changes.summary?.trim()) {
    next.summary = { ...next.summary, text: changes.summary.trim() };
  }

  const bullets = changes.bullets;
  if (bullets?.lines.length && next.experience?.[bullets.index]) {
    const current = bullets.mode === "append" ? splitBullets(next.experience[bullets.index].bullets || "") : [];
    next.experience[bullets.index] = {
      ...next.experience[bullets.index],
      bullets: [...new Set([...current, ...bullets.lines])].join("\n")
    };
  }

  if (changes.skills?.length) {
    const existing = splitByCommaOrLine(next.skills?.primarySkills || "");
    const known = new Set(existing.map((item) => item.toLowerCase()));
    const added = changes.skills.filter((item) => !known.has(item.toLowerCase()));
    next.skills = { ...next.skills, primarySkills: [...existing, ...added].join(", ") };
  }

  return next;
}
