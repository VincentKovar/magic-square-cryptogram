import { jsPDF } from 'jspdf';
import type { ExportOptions, GeneratedPuzzle, MagicSquarePart } from '../types/puzzle';
import { colToLabel, getReadoutLabel } from './magicSquare';
import { slugifyTitle } from './shareExport';

const INK = [15, 19, 26] as const;
const MUTED = [47, 55, 70] as const;
const LINE = [175, 184, 198] as const;
const LIGHT_BG = [242, 244, 247] as const;
const ACCENT = [24, 54, 152] as const;
const OK = [13, 98, 91] as const;

export function getSolverInstructionsText(readoutOrder: GeneratedPuzzle['config']['readoutOrder']): string {
  return (
    `1. Complete the empty squares so every row, column, and main diagonal equals the same number.  ` +
    `2. Match each scrambled letter to its square cell (order: ${getReadoutLabel(readoutOrder).toLowerCase()}).  ` +
    `3. Write each letter into the blank matching its cell number below.`
  );
}

function drawGridOnPdf(
  doc: jsPDF,
  part: MagicSquarePart,
  x: number,
  y: number,
  gridTotalSize: number,
  isAnswerKey: boolean,
  includeLetterOverlay: boolean
) {
  const n = part.order;
  const labelMargin = 6;
  const cellSize = (gridTotalSize - labelMargin) / n;
  const gx = x + labelMargin;
  const gy = y + labelMargin;

  // Column labels A, B, C...
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(n >= 8 ? 7 : 8.5);
  doc.setTextColor(...MUTED);
  for (let c = 0; c < n; c++) {
    doc.text(colToLabel(c), gx + c * cellSize + cellSize / 2, gy - 2, { align: 'center' });
  }
  // Row labels 1, 2, 3...
  for (let r = 0; r < n; r++) {
    doc.text(String(r + 1), gx - 2.5, gy + r * cellSize + cellSize / 2 + 1.2, { align: 'right' });
  }

  for (let r = 0; r < n; r++) {
    for (let c = 0; c < n; c++) {
      const cx = gx + c * cellSize;
      const cy = gy + r * cellSize;
      const isGiven = part.isGiven[r][c];
      const value = isAnswerKey ? part.solution[r][c] : part.puzzle[r][c];

      if (isAnswerKey && !isGiven) {
        doc.setFillColor(238, 242, 255);
      } else if (!isAnswerKey && isGiven) {
        doc.setFillColor(...LIGHT_BG);
      } else {
        doc.setFillColor(255, 255, 255);
      }
      doc.setDrawColor(...LINE);
      doc.setLineWidth(0.35);
      doc.rect(cx, cy, cellSize, cellSize, 'FD');

      // Corner scrambled letter
      const letter = part.letters[r][c];
      if (includeLetterOverlay && letter) {
        doc.setFont('courier', 'bold');
        doc.setFontSize(Math.max(6, Math.min(10, cellSize * 0.42)));
        doc.setTextColor(...ACCENT);
        doc.text(letter, cx + 1.8, cy + Math.max(3, cellSize * 0.3));
      } else if (includeLetterOverlay && part.isPadding[r][c]) {
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(Math.max(5.5, cellSize * 0.28));
        doc.setTextColor(...MUTED);
        doc.text('·', cx + 1.8, cy + Math.max(3, cellSize * 0.28));
      }

      // Cell number
      if (value !== null) {
        doc.setFont('courier', isGiven || isAnswerKey ? 'bold' : 'normal');
        doc.setFontSize(Math.max(7.5, Math.min(17, cellSize * 0.6)));
        if (isAnswerKey && !isGiven) {
          doc.setTextColor(...ACCENT);
        } else {
          doc.setTextColor(...INK);
        }
        const yOffset = includeLetterOverlay ? cellSize * 0.68 : cellSize * 0.58;
        doc.text(String(value), cx + cellSize / 2, cy + yOffset, { align: 'center' });
      }
    }
  }

  // Outer crisp border
  doc.setDrawColor(...INK);
  doc.setLineWidth(0.65);
  doc.rect(gx, gy, cellSize * n, cellSize * n, 'S');
}

function drawDecodedBlanks(
  doc: jsPDF,
  part: MagicSquarePart,
  x: number,
  y: number,
  maxWidth: number,
  includeWordBreaks: boolean,
  isAnswerKey: boolean
): number {
  const activeSlots = part.slots.filter((s) => !s.isPadding);
  const slotW = activeSlots.length > 42 ? 6.8 : 8.6;
  const gapNormal = 1.6;
  const gapWord = 5.2;
  const rowH = 12.5;

  let curX = x;
  let curY = y;

  for (let i = 0; i < activeSlots.length; i++) {
    const slot = activeSlots[i];
    const hasSpaceBefore = includeWordBreaks && slot.spaceBefore;
    const needed = slotW + (hasSpaceBefore ? gapWord : 0);

    if (curX + needed > x + maxWidth && curX > x) {
      curX = x;
      curY += rowH;
    } else if (hasSpaceBefore && curX > x) {
      curX += gapWord;
    }

    // Answer underline
    doc.setDrawColor(
      isAnswerKey ? OK[0] : MUTED[0],
      isAnswerKey ? OK[1] : MUTED[1],
      isAnswerKey ? OK[2] : MUTED[2]
    );
    doc.setLineWidth(0.45);
    doc.line(curX, curY + 5.8, curX + slotW, curY + 5.8);

    if (isAnswerKey) {
      doc.setFont('courier', 'bold');
      doc.setFontSize(activeSlots.length > 42 ? 8.5 : 10.5);
      doc.setTextColor(...OK);
      doc.text(slot.char, curX + slotW / 2, curY + 4.4, { align: 'center' });
    }

    // Magic number label underneath
    doc.setFont('courier', 'bold');
    doc.setFontSize(activeSlots.length > 42 ? 5.8 : 6.8);
    doc.setTextColor(...MUTED);
    doc.text(String(slot.magicNumber), curX + slotW / 2, curY + 8.8, { align: 'center' });

    curX += slotW + gapNormal;

    // Optional trailing punctuation
    if (includeWordBreaks && slot.punctuationAfter) {
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(9);
      doc.setTextColor(...INK);
      doc.text(slot.punctuationAfter, curX - 0.5, curY + 4.5);
      curX += slot.punctuationAfter.length * 2.2;
    }
  }

  return curY + rowH;
}

export function generatePuzzlePdf(puzzle: GeneratedPuzzle, options: ExportOptions): void {
  const format = options.pageSize === 'a4' ? 'a4' : 'letter';
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format });

  const pageW = doc.internal.pageSize.getWidth();
  const pageH = doc.internal.pageSize.getHeight();
  const margin = 16;
  const contentW = pageW - margin * 2;
  const title = puzzle.config.title.trim() || 'Magic Square Cipher';

  // --- SOLVER WORKSHEET PAGES ---
  puzzle.parts.forEach((part, idx) => {
    if (idx > 0) doc.addPage();

    let y = margin;

    // Header
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.5);
    doc.setTextColor(...MUTED);
    const kicker =
      puzzle.parts.length > 1
        ? `SOLVER WORKSHEET  ·  PART ${idx + 1} OF ${puzzle.parts.length}`
        : 'SOLVER WORKSHEET';
    doc.text(kicker, margin, y);
    if (options.creatorLine.trim()) {
      doc.text(options.creatorLine.trim(), pageW - margin, y, { align: 'right' });
    }
    y += 7.5;

    doc.setFont('times', 'bold');
    doc.setFontSize(22);
    doc.setTextColor(...INK);
    doc.text(title, margin, y);
    y += 6.5;

    // Minimal clean metadata (omit magic sum & difficulty by default)
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9.5);
    doc.setTextColor(...MUTED);
    const metaParts: string[] = [`${part.order} × ${part.order} Grid`];
    if (options.includeMagicSum) {
      metaParts.push(`Magic Sum: ${part.magicConstant}`);
    }
    if (options.includeDifficultyMeta) {
      metaParts.push(`${part.solvability.emptyCount} of ${part.solvability.totalCells} empty`);
      metaParts.push(part.solvability.deductionTier);
    }
    doc.text(metaParts.join('   ·   '), margin, y);
    y += 4;

    doc.setDrawColor(...LINE);
    doc.setLineWidth(0.4);
    doc.line(margin, y, pageW - margin, y);
    y += 6;

    // Creator note (only on part 1)
    if (idx === 0 && puzzle.config.creatorNote.trim()) {
      doc.setFont('helvetica', 'italic');
      doc.setFontSize(9.5);
      doc.setTextColor(...INK);
      const noteLines = doc.splitTextToSize(puzzle.config.creatorNote.trim(), contentW) as string[];
      doc.text(noteLines, margin, y);
      y += noteLines.length * 4.6 + 3;
    }

    // Instructions (only on part 1)
    if (idx === 0 && options.includeInstructions) {
      doc.setFillColor(...LIGHT_BG);
      doc.setDrawColor(...LINE);
      doc.setLineWidth(0.25);
      const steps = getSolverInstructionsText(puzzle.config.readoutOrder);
      const stepLines = doc.splitTextToSize(steps, contentW - 8) as string[];
      const boxH = stepLines.length * 4.4 + 6;
      doc.roundedRect(margin, y, contentW, boxH, 1.5, 1.5, 'FD');
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(8.8);
      doc.setTextColor(...INK);
      doc.text(stepLines, margin + 4, y + 5.2);
      y += boxH + 8;
    }

    const showSidePanel = options.includeMagicSum || options.includeNumberBank;

    if (showSidePanel) {
      const maxGridSize = Math.min(part.order >= 8 ? 114 : 98, contentW * 0.58);
      const gridSize = Math.max(60, maxGridSize);
      drawGridOnPdf(doc, part, margin, y, gridSize, false, options.includeLetterOverlay);

      const sideX = margin + gridSize + 10;
      const sideW = pageW - margin - sideX;
      let sy = y + 8;

      if (options.includeMagicSum) {
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(9.5);
        doc.setTextColor(...INK);
        doc.text('Target Magic Sum', sideX, sy);
        sy += 9;

        doc.setFont('courier', 'bold');
        doc.setFontSize(26);
        doc.setTextColor(...ACCENT);
        doc.text(String(part.magicConstant), sideX, sy);
        sy += 6;

        doc.setFont('helvetica', 'normal');
        doc.setFontSize(8.5);
        doc.setTextColor(...MUTED);
        doc.text('Every row, column, and diagonal', sideX, sy);
        sy += 9;
      }

      if (options.includeNumberBank) {
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(9);
        doc.setTextColor(...INK);
        doc.text('Numbers Used (Cross Off)', sideX, sy);
        sy += 5;

        doc.setFont('courier', 'normal');
        doc.setFontSize(8.2);
        doc.setTextColor(...MUTED);
        const bankStr = part.numberBank.join('  ');
        const bankLines = doc.splitTextToSize(bankStr, sideW) as string[];
        doc.text(bankLines, sideX, sy);
      }

      y += gridSize + 11;
    } else {
      // Clean centered magic square for maximum writing space
      const gridSize = Math.min(126, Math.max(82, part.order * 18));
      const startX = margin + (contentW - gridSize) / 2;
      drawGridOnPdf(doc, part, startX, y, gridSize, false, options.includeLetterOverlay);
      y += gridSize + 12;
    }

    // Optional Scrambled Letter Stream (off by default)
    if (options.includeScrambledList) {
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(9.5);
      doc.setTextColor(...INK);
      doc.text(`Scrambled Letters (${getReadoutLabel(puzzle.config.readoutOrder)})`, margin, y);
      y += 5;

      doc.setFont('courier', 'normal');
      doc.setFontSize(part.order >= 8 ? 7.5 : 8.5);
      doc.setTextColor(...INK);
      const tokens = part.scrambled.map((t) =>
        t.isPadding && !t.char ? `${t.coordLabel}:—` : `${t.coordLabel}:${t.char}`
      );
      const lineStr = tokens.join('   ');
      const tokLines = doc.splitTextToSize(lineStr, contentW) as string[];
      doc.text(tokLines, margin, y);
      y += tokLines.length * 4.5 + 7;
    }

    // Decoded Message Answer Blanks (always kept)
    doc.setDrawColor(...LINE);
    doc.setLineWidth(0.3);
    doc.line(margin, y, pageW - margin, y);
    y += 7;

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9.5);
    doc.setTextColor(...INK);
    doc.text('Decoded Message (Write Each Letter Above Its Cell Number)', margin, y);
    y += 7;

    if (y > pageH - 42) {
      doc.addPage();
      y = margin + 4;
    }
    drawDecodedBlanks(doc, part, margin, y, contentW, options.includeWordBreaks, false);

    // Subtle footer
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.5);
    doc.setTextColor(...MUTED);
    doc.text(`Squarecipher  ·  Page ${idx + 1}`, pageW / 2, pageH - 9, { align: 'center' });
  });

  // --- OPTIONAL ANSWER KEY PAGES ---
  if (options.includeAnswerKey) {
    doc.addPage();
    let y = margin;
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.5);
    doc.setTextColor(...OK);
    doc.text('ANSWER KEY  ·  DO NOT SHARE WITH SOLVER', margin, y);
    y += 7;

    doc.setFont('times', 'bold');
    doc.setFontSize(18);
    doc.setTextColor(...INK);
    doc.text(`${title} — Solution`, margin, y);
    y += 7;

    doc.setFont('courier', 'bold');
    doc.setFontSize(11);
    doc.setTextColor(...OK);
    const fullLines = doc.splitTextToSize(puzzle.decodedSummary, contentW) as string[];
    doc.text(fullLines, margin, y);
    y += fullLines.length * 5.2 + 8;

    puzzle.parts.forEach((part, idx) => {
      const neededHeight = 82;
      if (y + neededHeight > pageH - margin) {
        doc.addPage();
        y = margin;
      }

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(10);
      doc.setTextColor(...INK);
      const partLabel =
        puzzle.parts.length > 1
          ? `Part ${idx + 1} of ${puzzle.parts.length}  ·  ${part.order} × ${part.order}  ·  Magic Sum ${part.magicConstant}`
          : `Completed ${part.order} × ${part.order} Grid  ·  Magic Sum ${part.magicConstant}`;
      doc.text(partLabel, margin, y);
      y += 4;

      const keyGridSize = Math.min(68, contentW * 0.44);
      drawGridOnPdf(doc, part, margin, y, keyGridSize, true, options.includeLetterOverlay);

      const blankX = margin + keyGridSize + 10;
      const blankW = pageW - margin - blankX;
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(8.5);
      doc.setTextColor(...MUTED);
      doc.text('Decoded Order:', blankX, y + 8);
      const endY = drawDecodedBlanks(
        doc,
        part,
        blankX,
        y + 13,
        blankW,
        options.includeWordBreaks,
        true
      );
      y = Math.max(y + keyGridSize + 12, endY + 8);
    });
  }

  doc.save(`${slugifyTitle(title)}.pdf`);
}
