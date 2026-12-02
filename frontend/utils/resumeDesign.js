import { FONT_STACKS } from "../components/resume-engine/constants.js";

/*
 * Applies the "Design" panel to any template after it renders.
 * Every control is relative to its default, so an untouched panel changes nothing.
 */
export const DESIGN_DEFAULTS = {
  fontStyle: "default",
  fontSize: 11,
  headingSize: 34,
  sectionSpacing: 18,
  paragraphSpacing: 8,
  lineSpacing: 1.45,
  sideMargin: 24,
  paragraphIndent: 0
};

const px = (value) => Number.parseFloat(value) || 0;

function toRgb(hex) {
  const match = /^#?([0-9a-f]{6})$/i.exec(String(hex || ""));
  if (!match) return null;
  const value = Number.parseInt(match[1], 16);
  return `rgb(${value >> 16}, ${(value >> 8) & 255}, ${value & 255})`;
}

function applyType(page, settings) {
  const textScale = settings.fontSize / DESIGN_DEFAULTS.fontSize;
  const headingScale = settings.headingSize / DESIGN_DEFAULTS.headingSize;
  const lineScale = settings.lineSpacing / DESIGN_DEFAULTS.lineSpacing;
  const family = FONT_STACKS[settings.fontStyle];
  if (textScale === 1 && headingScale === 1 && lineScale === 1 && !family) return;

  // Read every size before writing any, so inherited values are not scaled twice.
  const changes = Array.from(page.querySelectorAll("*"))
    .filter((el) => !el.closest("svg"))
    .map((el) => {
      const style = window.getComputedStyle(el);
      const scale = el.closest("h1") ? headingScale : textScale;
      return { el, size: px(style.fontSize) * scale, line: px(style.lineHeight) * scale * lineScale };
    });

  changes.forEach(({ el, size, line }) => {
    el.style.fontSize = `${size}px`;
    if (line) el.style.lineHeight = `${line}px`;
    if (family) el.style.fontFamily = family;
  });
}

function addTo(el, property, delta) {
  const current = px(window.getComputedStyle(el)[property]);
  el.style[property] = `${Math.max(0, current + delta)}px`;
}

function applySpacing(page, settings) {
  const sectionDelta = settings.sectionSpacing - DESIGN_DEFAULTS.sectionSpacing;
  if (sectionDelta) {
    const blocks = new Set(
      Array.from(page.querySelectorAll("h2, h3")).map((heading) => heading.closest("section") || heading)
    );
    blocks.forEach((block) => addTo(block, "marginTop", sectionDelta));
  }

  const paragraphDelta = settings.paragraphSpacing - DESIGN_DEFAULTS.paragraphSpacing;
  if (paragraphDelta) page.querySelectorAll("p, li").forEach((el) => addTo(el, "marginBottom", paragraphDelta / 2));

  const marginDelta = settings.sideMargin - DESIGN_DEFAULTS.sideMargin;
  if (marginDelta) {
    let targets = [page];
    if (!px(window.getComputedStyle(page).paddingLeft)) {
      const columns = page.querySelectorAll("main, aside");
      targets = columns.length ? Array.from(columns) : Array.from(page.children);
    }
    targets.forEach((el) => {
      addTo(el, "paddingLeft", marginDelta);
      addTo(el, "paddingRight", marginDelta);
    });
  }

  if (settings.paragraphIndent) {
    page.querySelectorAll("p").forEach((el) => {
      if (el.textContent.trim().length > 80) el.style.textIndent = `${settings.paragraphIndent}px`;
    });
  }
}

function applyAccent(page, from, to) {
  const source = toRgb(from);
  const target = toRgb(to);
  if (!source || !target || source === target) return;
  const properties = ["color", "backgroundColor", "borderTopColor", "borderBottomColor", "borderLeftColor", "borderRightColor"];
  const changes = [];
  [page, ...page.querySelectorAll("*")].forEach((el) => {
    const style = window.getComputedStyle(el);
    properties.forEach((property) => {
      if (style[property] === source) changes.push([el, property]);
    });
  });
  changes.forEach(([el, property]) => { el.style[property] = target; });
}

export function applyResumeDesign(root, designSettings, templateAccent) {
  if (!root || !designSettings) return;
  const settings = { ...DESIGN_DEFAULTS };
  Object.keys(DESIGN_DEFAULTS).forEach((key) => {
    if (designSettings[key] !== undefined) settings[key] = designSettings[key];
  });
  root.querySelectorAll("[data-resume-page='true']").forEach((page) => {
    applyAccent(page, templateAccent, designSettings.accentColor);
    applyType(page, settings);
    applySpacing(page, settings);
  });
}
