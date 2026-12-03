/*
 * Text of a PDF in the order a person reads it. Design tools often store a page's text in a
 * scrambled order (all headings, then all titles, then all dates), and pdf-parse on its own
 * also glues together pieces that sit apart ("IndiaMay 2025"). So the text is rebuilt from
 * where each piece sits on the page: columns first, then blocks from top to bottom.
 */

const box = (item) => {
  const [, , , scale, x, y] = item.transform;
  const size = Math.abs(scale) || item.height || 10;
  return { str: item.str, x, right: x + (item.width || 0), y, size, top: y + size };
};

const median = (values) => [...values].sort((a, b) => a - b)[Math.floor(values.length / 2)] || 10;

/* Pieces on one baseline become one line; a wide gap shows as three spaces. */
function toLines(boxes) {
  const rows = [];
  for (const piece of [...boxes].sort((a, b) => b.y - a.y || a.x - b.x)) {
    const row = rows.find((candidate) => Math.abs(candidate.y - piece.y) <= piece.size * 0.5);
    if (row) row.pieces.push(piece);
    else rows.push({ y: piece.y, pieces: [piece] });
  }
  return rows
    .map(({ pieces }) => {
      let line = "";
      let end = 0;
      for (const { str, x, right, size } of pieces.sort((a, b) => a.x - b.x)) {
        const gap = x - end;
        const spaced = !line || /\s$/.test(line) || /^\s/.test(str);
        line += !line ? str : (gap > size * 1.6 ? "   " : gap > size * 0.15 && !spaced ? " " : "") + str;
        end = right;
      }
      return line.trim();
    })
    .filter(Boolean);
}

/* Cuts boxes wherever a clear empty strip runs across them, horizontally or vertically. */
function cut(boxes, start, end, minimum) {
  const groups = [];
  let reach = null;
  for (const piece of [...boxes].sort((a, b) => start(a) - start(b))) {
    if (reach === null || start(piece) - reach > minimum) groups.push([]);
    groups[groups.length - 1].push(piece);
    reach = reach === null ? end(piece) : Math.max(reach, end(piece));
  }
  return groups;
}

const columns = (boxes, minimum) => cut(boxes, (b) => b.x, (b) => b.right, minimum);
const blocks = (boxes, minimum) => cut(boxes, (b) => -b.top, (b) => -b.y, minimum);
const realColumn = (group, lines) => toLines(group).length >= lines && group.map((b) => b.str).join("").trim().length > 6;

/* Two page columns, split at the widest strip that leaves real content on both sides. */
function sideColumns(boxes, minimum) {
  const parts = columns(boxes, minimum);
  const gaps = parts.slice(1).map((part, index) => ({
    at: index + 1,
    width: Math.min(...part.map((b) => b.x)) - Math.max(...parts[index].map((b) => b.right))
  }));
  for (const { at } of gaps.sort((a, b) => b.width - a.width)) {
    const sides = [parts.slice(0, at).flat(), parts.slice(at).flat()];
    if (sides.every((side) => realColumn(side, 8))) return sides;
  }
  return null;
}

function read(boxes, pageWidth, bodySize, wholePage = false) {
  // A page split into side columns: an empty strip with plenty of lines on both sides. A header
  // running across the top may sit above them.
  // Looked for only once, on the whole page: inside a column, narrow splits belong to single entries.
  const rows = wholePage ? blocks(boxes, 0) : [];
  const height = (list) => Math.max(...list.map((b) => b.top)) - Math.min(...list.map((b) => b.y));
  for (let skipped = 0; skipped < rows.length; skipped += 1) {
    const header = rows.slice(0, skipped).flat();
    if (header.length && height(header) > height(boxes) * 0.25) break;
    const sides = sideColumns(rows.slice(skipped).flat(), pageWidth * 0.045);
    if (sides) {
      return [...(header.length ? read(header, pageWidth, bodySize) : []), ...sides.flatMap((side) => read(side, pageWidth, bodySize))];
    }
  }

  const stacked = blocks(boxes, bodySize * 1.2);
  if (stacked.length > 1) return stacked.flatMap((block) => read(block, pageWidth, bodySize));

  // Inside one block, such as dates on the left of a description.
  const beside = columns(boxes, bodySize * 2);
  if (beside.length > 1 && beside.every((side) => realColumn(side, 2))) return beside.flatMap((side) => read(side, pageWidth, bodySize));
  return toLines(boxes);
}

/* The largest text on the page is normally the name; it goes first, with the line under it. */
function nameFirst(lines, boxes, bodySize) {
  const largest = boxes.reduce((best, piece) => (piece.size > best.size ? piece : best), boxes[0]);
  if (largest.size < bodySize * 1.8) return lines;
  const name = toLines(boxes.filter((piece) => Math.abs(piece.y - largest.y) <= largest.size * 0.4 && piece.size >= largest.size * 0.9))[0];
  if (!/^[A-Za-z][A-Za-z .'-]{3,49}$/.test(name || "") || !/\s/.test(name)) return lines;
  const index = lines.findIndex((line) => line.includes(name));
  if (index <= 0) return lines;
  const next = lines[index + 1] || "";
  const isSubtitle = /^[A-Za-z][A-Za-z .&/|,-]{3,60}$/.test(next) && !/^(contact|about( me)?|summary|profile|(work )?experience|education|skills|expertise)$/i.test(next);
  const moved = lines.splice(index, isSubtitle ? 2 : 1);
  return [...moved, ...lines];
}

/* `items` are pdf.js text items: { str, width, height, transform: [.., .., .., .., x, y] }. */
export function joinTextItems(items, pageWidth = 595) {
  const boxes = items.filter((item) => item.str.trim()).map(box);
  if (!boxes.length) return "";
  const bodySize = median(boxes.map((piece) => piece.size));
  return nameFirst(read(boxes, pageWidth, bodySize, true), boxes, bodySize).join("\n");
}

export async function renderPdfPage(pageData) {
  const content = await pageData.getTextContent({ normalizeWhitespace: false, disableCombineTextItems: false });
  const width = pageData.view ? pageData.view[2] - pageData.view[0] : 595;
  return joinTextItems(content.items, width);
}
