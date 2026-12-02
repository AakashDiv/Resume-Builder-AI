import html2canvas from "html2canvas";
import { jsPDF } from "jspdf";
import { getA4Height } from "./resumePaginate.js";

const SCALE = 2;

/*
 * Invisible text on top of each page image, so the PDF can be selected, searched
 * and read by applicant tracking systems.
 */
function addTextLayer(pdf, pageNode, pageIndex, ptPerPx) {
  const pageRect = pageNode.getBoundingClientRect();
  const pageHeight = getA4Height(pageNode);
  const walker = document.createTreeWalker(pageNode, NodeFilter.SHOW_TEXT);
  const range = document.createRange();

  for (let node = walker.nextNode(); node; node = walker.nextNode()) {
    const style = window.getComputedStyle(node.parentElement);
    const fontPx = Number.parseFloat(style.fontSize) || 11;
    let line = null;

    const flush = () => {
      if (!line) return;
      const y = line.top + line.height / 2;
      if (Math.floor(y / pageHeight) === pageIndex) {
        const text = style.textTransform === "uppercase" ? line.text.toUpperCase() : line.text;
        pdf.setFontSize(fontPx * ptPerPx);
        const natural = pdf.getTextWidth(text);
        const wanted = (line.right - line.left) * ptPerPx;
        // The trailing space keeps neighbouring pieces from being read as one word.
        pdf.text(`${text} `, line.left * ptPerPx, (y - pageIndex * pageHeight) * ptPerPx, {
          baseline: "middle",
          renderingMode: "invisible",
          horizontalScale: natural ? wanted / natural : 1
        });
      }
      line = null;
    };

    for (const match of node.textContent.matchAll(/\S+/g)) {
      range.setStart(node, match.index);
      range.setEnd(node, match.index + match[0].length);
      const rect = range.getBoundingClientRect();
      if (!rect.width) continue;
      const left = rect.left - pageRect.left;
      const top = rect.top - pageRect.top;
      if (line && Math.abs(top - line.top) < fontPx / 2) {
        line.text += ` ${match[0]}`;
        line.right = left + rect.width;
      } else {
        flush();
        line = { text: match[0], left, right: left + rect.width, top, height: rect.height };
      }
    }
    flush();
  }
}

function printPdf(pdf) {
  document.getElementById("resume-print-frame")?.remove();
  const frame = document.createElement("iframe");
  frame.id = "resume-print-frame";
  frame.style.cssText = "position:fixed;width:0;height:0;border:0;";
  frame.onload = () => frame.contentWindow?.print();
  frame.src = URL.createObjectURL(pdf.output("blob"));
  document.body.appendChild(frame);
}

export async function exportResumePdf(root, fileName, { print = false } = {}) {
  const pdf = new jsPDF("p", "pt", "a4");
  const pdfWidth = pdf.internal.pageSize.getWidth();
  const pdfHeight = pdf.internal.pageSize.getHeight();
  const found = Array.from(root.querySelectorAll("[data-resume-page='true']"));
  const pageNodes = found.length ? found : [root];

  await document.fonts?.ready;

  // Tailwind's `img { display: block }` makes html2canvas draw all text too low.
  const fix = document.createElement("style");
  fix.textContent = "body > div:last-child img { display: inline-block; }";
  document.head.appendChild(fix);

  try {
    let first = true;
    for (const pageNode of pageNodes) {
      const canvas = await html2canvas(pageNode, {
        scale: SCALE,
        backgroundColor: "#ffffff",
        useCORS: true,
        scrollX: 0,
        scrollY: 0
      });
      const sheetHeight = getA4Height(pageNode);
      const count = Math.max(1, Math.round(pageNode.offsetHeight / sheetHeight));

      for (let index = 0; index < count; index += 1) {
        const slice = document.createElement("canvas");
        slice.width = canvas.width;
        slice.height = Math.round(sheetHeight * SCALE);
        const context = slice.getContext("2d");
        context.fillStyle = "#ffffff";
        context.fillRect(0, 0, slice.width, slice.height);
        context.drawImage(canvas, 0, -Math.round(index * sheetHeight * SCALE));

        if (!first) pdf.addPage();
        first = false;
        pdf.addImage(slice.toDataURL("image/png"), "PNG", 0, 0, pdfWidth, pdfHeight, undefined, "FAST");
        addTextLayer(pdf, pageNode, index, pdfWidth / pageNode.offsetWidth);
      }
    }
  } finally {
    fix.remove();
  }

  if (print) printPdf(pdf);
  else pdf.save(fileName);
}
