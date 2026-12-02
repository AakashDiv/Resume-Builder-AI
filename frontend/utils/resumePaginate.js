/*
 * One A4 pagination pass for every resume template.
 * Templates render as a normal flowing document; this pushes any line that would be
 * cut by a page edge down to the next page, then sizes the sheet to whole A4 pages.
 * The preview and the PDF export both use the result, so they always match.
 */

const A4_RATIO = 297 / 210;
const PAGE_TOP = 42;      // breathing room at the top of continuation pages (px)
const PAGE_BOTTOM = 24;   // keep text this far above the page edge
const HEADING_KEEP = 56;  // a heading needs this much room for the content after it
const ENTRY_KEEP = 34;    // an entry's title row keeps at least one line below it
const ROW_MAX = 130;      // small flex/grid rows move as a single unit

export function getA4Height(pageNode) {
  return pageNode.offsetWidth * A4_RATIO;
}

function hasOwnText(el) {
  return Array.from(el.childNodes).some((node) => node.nodeType === 3 && node.textContent.trim());
}

function isInsideAbsolute(el, page) {
  for (let node = el; node && node !== page; node = node.parentElement) {
    const position = window.getComputedStyle(node).position;
    if (position === "absolute" || position === "fixed") return true;
  }
  return false;
}

function isRowLayout(style) {
  if (style.display.includes("grid")) return true;
  return style.display.includes("flex") && !style.flexDirection.startsWith("column");
}

function toUnit(el, page) {
  let unit = el;
  while (unit.parentElement && unit !== page && window.getComputedStyle(unit).display === "inline") {
    unit = unit.parentElement;
  }
  // Title, employer and date that sit in one small row move together.
  for (let node = unit; node.parentElement && node.parentElement !== page; node = node.parentElement) {
    const parent = node.parentElement;
    if (parent.offsetHeight <= ROW_MAX && isRowLayout(window.getComputedStyle(parent))) unit = parent;
  }
  return unit;
}

function collectUnits(page) {
  const units = new Set();
  page.querySelectorAll("*").forEach((el) => {
    if (el.closest("svg") && el.tagName.toLowerCase() !== "svg") return;
    const isMedia = el.tagName === "IMG";
    if (!isMedia && !hasOwnText(el)) return;
    const unit = toUnit(el, page);
    if (unit !== page && !isInsideAbsolute(unit, page)) units.add(unit);
  });
  const list = Array.from(units);
  return list.filter((unit) => !list.some((other) => other !== unit && other.contains(unit)));
}

function measure(el, page) {
  const pageRect = page.getBoundingClientRect();
  const scale = pageRect.width / page.offsetWidth || 1; // preview is CSS-scaled
  const rect = el.getBoundingClientRect();
  return {
    top: (rect.top - pageRect.top) / scale,
    bottom: (rect.bottom - pageRect.top) / scale,
    height: rect.height / scale
  };
}

function paginatePage(page) {
  const pageHeight = getA4Height(page);
  if (!pageHeight) return 1;
  const units = collectUnits(page);

  units.forEach((unit) => {
    const box = measure(unit, page);
    if (!box.height) return;
    const index = Math.max(0, Math.floor(box.top / pageHeight));
    const limit = (index + 1) * pageHeight - PAGE_BOTTOM;
    let keep = 0;
    if (/^H[2-4]$/.test(unit.tagName)) keep = HEADING_KEEP;
    else if (isRowLayout(window.getComputedStyle(unit)) && unit.nextElementSibling) keep = ENTRY_KEEP;
    let target = null;

    if (box.bottom + keep > limit && box.height + keep < pageHeight - PAGE_TOP - PAGE_BOTTOM) {
      target = (index + 1) * pageHeight + PAGE_TOP;
    } else if (index > 0 && box.top - index * pageHeight < PAGE_TOP - 12) {
      target = index * pageHeight + PAGE_TOP;
    }
    if (target === null) return;

    // Collapsing margins can absorb part of the shift, so correct until it lands.
    for (let attempt = 0; attempt < 3; attempt += 1) {
      const gap = target - measure(unit, page).top;
      if (gap <= 1) break;
      const margin = Number.parseFloat(window.getComputedStyle(unit).marginTop) || 0;
      unit.style.marginTop = `${margin + gap}px`;
    }
  });

  const lowest = units.reduce((max, unit) => Math.max(max, measure(unit, page).bottom), 0);
  const count = Math.max(1, Math.ceil((lowest - 2) / pageHeight));
  page.style.height = `${count * pageHeight}px`;
  page.style.minHeight = `${count * pageHeight}px`;
  page.style.overflow = "hidden";
  return count;
}

export function paginateResumeDom(root) {
  if (!root) return 1;
  const pages = Array.from(root.querySelectorAll("[data-resume-page='true']"));
  if (!pages.length) return 1;
  return pages.reduce((total, page) => total + paginatePage(page), 0);
}
