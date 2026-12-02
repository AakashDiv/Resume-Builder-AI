import { jsPDF } from "jspdf";

const MARGIN = 56;
const FONT_SIZE = 11;
const LINE = 16;

/* The built-in PDF fonts cover Western characters only; swap the common extras. */
function printable(text) {
  return String(text || "")
    .replace(/[‘’]/g, "'")
    .replace(/[“”]/g, '"')
    .replace(/[–—]/g, "-")
    .replace(/…/g, "...")
    .replace(/•/g, "-")
    .replace(/\r/g, "");
}

export function hasUnsupportedCharacters(text) {
  return /[^\u0000-ÿ]/.test(printable(text));
}

export function downloadCoverLetterPdf(text, { company = "" } = {}) {
  const pdf = new jsPDF("p", "pt", "a4");
  const width = pdf.internal.pageSize.getWidth() - MARGIN * 2;
  const bottom = pdf.internal.pageSize.getHeight() - MARGIN;
  pdf.setFont("helvetica", "normal");
  pdf.setFontSize(FONT_SIZE);

  let y = MARGIN;
  for (const paragraph of printable(text).trim().split("\n")) {
    const lines = paragraph.trim() ? pdf.splitTextToSize(paragraph, width) : [""];
    for (const line of lines) {
      if (y > bottom) {
        pdf.addPage();
        y = MARGIN;
      }
      pdf.text(line, MARGIN, y);
      y += LINE;
    }
  }

  const slug = String(company).trim().toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
  pdf.save(`cover-letter-${slug || "draft"}.pdf`);
}
