import LZString from 'lz-string';
import type { ExportOptions, GeneratedPuzzle, PuzzleConfig } from '../types/puzzle';
import { getReadoutLabel } from './magicSquare';

const HASH_PREFIX = '#solve=';

export function encodePuzzleToUrl(config: PuzzleConfig): string {
  const payload = JSON.stringify({ v: 1, c: config });
  const compressed = LZString.compressToEncodedURIComponent(payload);
  const base = `${window.location.origin}${window.location.pathname}`;
  return `${base}${HASH_PREFIX}${compressed}`;
}

export function decodePuzzleFromHash(): PuzzleConfig | null {
  if (typeof window === 'undefined') return null;
  const hash = window.location.hash;
  if (!hash.startsWith(HASH_PREFIX)) return null;
  try {
    const compressed = hash.slice(HASH_PREFIX.length);
    const json = LZString.decompressFromEncodedURIComponent(compressed);
    if (!json) return null;
    const parsed = JSON.parse(json) as { v?: number; c?: PuzzleConfig };
    if (!parsed || !parsed.c || typeof parsed.c.message !== 'string') return null;
    return parsed.c;
  } catch {
    return null;
  }
}

export function clearPuzzleHash(): void {
  if (typeof window === 'undefined') return;
  if (window.location.hash.startsWith(HASH_PREFIX)) {
    window.history.replaceState(null, '', `${window.location.pathname}${window.location.search}`);
  }
}

export function downloadFile(filename: string, content: string, mimeType: string): void {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function slugifyTitle(title: string): string {
  const cleaned = title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 48);
  return cleaned || 'magic-square-cipher';
}

export function buildPlainTextExport(puzzle: GeneratedPuzzle, options: ExportOptions): string {
  const lines: string[] = [];
  const title = puzzle.config.title.trim() || 'Magic Square Cipher';
  lines.push(title.toUpperCase());
  lines.push('='.repeat(Math.min(60, Math.max(24, title.length))));
  if (puzzle.config.creatorNote.trim()) {
    lines.push('');
    lines.push(puzzle.config.creatorNote.trim());
  }
  if (options.includeInstructions) {
    lines.push('');
    lines.push('HOW TO SOLVE:');
    lines.push('1. Complete the empty squares so every row, column, and main diagonal equals the same number.');
    lines.push(
      `2. Match each scrambled letter to its square cell (order: ${getReadoutLabel(puzzle.config.readoutOrder).toLowerCase()}).`
    );
    lines.push('3. Write each letter into the blank matching its cell number below.');
  }

  for (const part of puzzle.parts) {
    const metaItems: string[] = [`${part.order}x${part.order}`];
    if (options.includeMagicSum) metaItems.push(`Magic Sum: ${part.magicConstant}`);
    if (options.includeDifficultyMeta) {
      metaItems.push(`${part.solvability.emptyCount} missing`);
      metaItems.push(part.solvability.deductionTier);
    }

    lines.push('');
    lines.push(
      puzzle.parts.length > 1
        ? `--- Part ${part.partIndex + 1} of ${part.totalParts} (${metaItems.join(' · ')}) ---`
        : `--- ${metaItems.join(' · ')} ---`
    );
    lines.push('');

    // Grid ASCII with corner letters
    const maxNumWidth = Math.max(2, ...part.numberBank.map((n) => String(n).length));
    const cellWidth = options.includeLetterOverlay ? maxNumWidth + 3 : maxNumWidth + 2;

    for (let r = 0; r < part.order; r++) {
      const rowCells = part.puzzle[r].map((val, c) => {
        const letter = part.letters[r][c] || ' ';
        const numStr = val !== null ? String(val) : '_'.repeat(Math.min(2, maxNumWidth));
        const raw = options.includeLetterOverlay ? `${letter}:${numStr}` : numStr;
        return raw.padStart(cellWidth, ' ');
      });
      const suffix = options.includeMagicSum ? `   = ${part.magicConstant}` : '';
      lines.push(' | ' + rowCells.join(' | ') + ' |' + suffix);
    }

    if (options.includeNumberBank) {
      lines.push('');
      lines.push('Numbers used: ' + part.numberBank.join(', '));
    }

    if (options.includeScrambledList) {
      lines.push('');
      lines.push('Scrambled letters (' + getReadoutLabel(puzzle.config.readoutOrder) + '):');
      lines.push(
        part.scrambled
          .map((t) =>
            t.isPadding && !t.char ? `${t.coordLabel}:[blank]` : `${t.coordLabel}:${t.char}`
          )
          .join('  ')
      );
    }

    lines.push('');
    lines.push('Decoded Message (Write Each Letter Above Its Cell Number):');
    const blanks = part.slots
      .filter((s) => !s.isPadding)
      .map((s) => {
        const sep = options.includeWordBreaks && s.spaceBefore ? '   ' : ' ';
        const punct = options.includeWordBreaks ? s.punctuationAfter : '';
        return `${sep}[${s.magicNumber}:_]${punct}`;
      })
      .join('');
    lines.push(blanks.trimStart());
  }

  if (options.includeAnswerKey) {
    lines.push('');
    lines.push('');
    lines.push('ANSWER KEY');
    lines.push('----------');
    lines.push(`Full message: ${puzzle.decodedSummary}`);
    for (const part of puzzle.parts) {
      lines.push('');
      lines.push(
        puzzle.parts.length > 1
          ? `Part ${part.partIndex + 1} (${part.order}x${part.order}, Sum ${part.magicConstant}): ${part.segmentDisplay}`
          : `Solved Grid (Sum ${part.magicConstant}):`
      );
      const maxNumWidth = Math.max(2, ...part.numberBank.map((n) => String(n).length));
      for (let r = 0; r < part.order; r++) {
        lines.push('  ' + part.solution[r].map((v) => String(v).padStart(maxNumWidth + 1, ' ')).join(' '));
      }
    }
  }

  return lines.join('\n');
}

export function serializePuzzleJson(puzzle: GeneratedPuzzle): string {
  return JSON.stringify(
    {
      format: 'squarecipher-v1',
      exportedAt: new Date().toISOString(),
      config: puzzle.config,
    },
    null,
    2
  );
}

export function parseImportedJson(raw: string): PuzzleConfig | null {
  try {
    const parsed = JSON.parse(raw) as { config?: PuzzleConfig; message?: string };
    const cfg = parsed.config ?? (parsed as unknown as PuzzleConfig);
    if (!cfg || typeof cfg.message !== 'string') return null;
    return cfg;
  } catch {
    return null;
  }
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/**
 * Generates a completely self-contained offline interactive HTML file for the solver.
 * Omits magic sum, difficulty, numbers used, and separate scrambled letter list by default.
 */
export function buildStandaloneHtml(puzzle: GeneratedPuzzle, options: ExportOptions): string {
  const safeTitle = escapeHtml(puzzle.config.title.trim() || 'Magic Square Cipher');
  const safeNote = escapeHtml(puzzle.config.creatorNote.trim());
  const payload = {
    title: puzzle.config.title.trim() || 'Magic Square Cipher',
    note: puzzle.config.creatorNote.trim(),
    readoutLabel: getReadoutLabel(puzzle.config.readoutOrder),
    showInstructions: options.includeInstructions,
    showMagicSum: options.includeMagicSum,
    showDifficultyMeta: options.includeDifficultyMeta,
    showWordBreaks: options.includeWordBreaks,
    showLetterOverlay: options.includeLetterOverlay,
    showNumberBank: options.includeNumberBank,
    showScrambledList: options.includeScrambledList,
    parts: puzzle.parts.map((p) => ({
      partIndex: p.partIndex,
      totalParts: p.totalParts,
      order: p.order,
      magicConstant: p.magicConstant,
      puzzle: p.puzzle,
      isGiven: p.isGiven,
      solution: p.solution,
      letters: p.letters,
      isPadding: p.isPadding,
      numberBank: p.numberBank,
      emptyCount: p.solvability.emptyCount,
      tier: p.solvability.deductionTier,
      scrambled: p.scrambled.map((s) => ({
        coordLabel: s.coordLabel,
        char: s.char,
        isPadding: s.isPadding,
        row: s.row,
        col: s.col,
      })),
      slots: p.slots.filter((s) => !s.isPadding).map((s) => ({
        magicNumber: s.magicNumber,
        char: s.char,
        spaceBefore: s.spaceBefore,
        punctuationAfter: s.punctuationAfter,
        row: s.row,
        col: s.col,
      })),
    })),
  };

  const jsonSafe = JSON.stringify(payload).replace(/</g, '\\u003c').replace(/>/g, '\\u003e');

  return `<!doctype html>
<html lang="en">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width, initial-scale=1.0" />
<title>${safeTitle} — Interactive Puzzle</title>
<style>
  * { box-sizing: border-box; }
  body { margin: 0; font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; background: #f8f9fa; color: #0f131a; line-height: 1.5; }
  .wrap { max-width: 920px; margin: 0 auto; padding: 32px 20px 64px; }
  h1 { font-family: Georgia, serif; font-size: 32px; margin: 0 0 8px; letter-spacing: -0.02em; color: #0f131a; }
  .meta { color: #2f3746; font-size: 14px; margin-bottom: 16px; }
  .note { background: #fff; border: 1px solid #cbd2dc; border-radius: 10px; padding: 14px 18px; color: #0f131a; margin-bottom: 16px; font-size: 15px; font-style: italic; }
  .instructions { background: #f1f3f6; border: 1px solid #cbd2dc; border-radius: 10px; padding: 12px 16px; color: #0f131a; margin-bottom: 20px; font-size: 13.5px; }
  .tabs { display: flex; gap: 8px; flex-wrap: wrap; margin-bottom: 20px; }
  .tab { padding: 8px 14px; border: 1px solid #9aa5b4; background: #fff; color: #0f131a; border-radius: 8px; cursor: pointer; font-size: 14px; font-weight: 600; }
  .tab.active { background: #1e40af; color: #fff; border-color: #1e40af; }
  .card { background: #fff; border: 1px solid #cbd2dc; border-radius: 12px; padding: 24px; margin-bottom: 20px; }
  .toolbar { display: flex; gap: 8px; flex-wrap: wrap; align-items: center; margin-bottom: 18px; }
  .btn { padding: 8px 14px; border: 1px solid #9aa5b4; background: #fff; color: #0f131a; border-radius: 8px; cursor: pointer; font-size: 13px; font-weight: 600; }
  .btn:hover { background: #f1f3f6; }
  .btn.primary { background: #1e40af; border-color: #1e40af; color: #fff; }
  .grid-outer { display: flex; justify-content: center; overflow-x: auto; padding-bottom: 8px; }
  .grid-wrap { display: inline-grid; gap: 6px; align-items: center; }
  .cell { width: 62px; height: 62px; border: 1.5px solid #9aa5b4; border-radius: 8px; position: relative; background: #fff; display: flex; align-items: center; justify-content: center; }
  .cell.given { background: #eef1f5; border-color: #6b7280; }
  .cell.selected { border-color: #1e40af; box-shadow: 0 0 0 3px #e0e7ff; }
  .cell.dup { border-color: #b91c1c; background: #fef2f2; }
  .cell input { width: 100%; height: 100%; border: 0; background: transparent; text-align: center; font-family: ui-monospace, Menlo, monospace; font-size: 20px; font-weight: 700; color: #0f131a; outline: none; padding-top: 8px; }
  .cell .corner { position: absolute; top: 3px; left: 6px; font-family: ui-monospace, Menlo, monospace; font-size: 11px; font-weight: 700; color: #1e40af; pointer-events: none; }
  .sum-pill { font-family: ui-monospace, Menlo, monospace; font-size: 13px; font-weight: 700; text-align: center; padding: 4px 6px; border-radius: 6px; color: #2f3746; min-width: 48px; background: #f1f3f6; }
  .sum-pill.exact { color: #0d625b; background: #f0fdfa; }
  .sum-pill.bad { color: #b45309; background: #fffbeb; }
  .bank { display: flex; flex-wrap: wrap; gap: 6px; margin-top: 16px; }
  .num-chip { font-family: ui-monospace, Menlo, monospace; padding: 5px 10px; border: 1px solid #9aa5b4; border-radius: 6px; font-size: 13px; font-weight: 600; background: #fff; color: #0f131a; cursor: pointer; }
  .num-chip.used { opacity: 0.4; text-decoration: line-through; }
  .scrambled { display: flex; flex-wrap: wrap; gap: 8px; margin-top: 10px; }
  .tok { font-family: ui-monospace, Menlo, monospace; font-size: 13px; font-weight: 600; padding: 6px 10px; border: 1px solid #cbd2dc; border-radius: 6px; background: #f8f9fa; color: #0f131a; }
  .decoded { display: flex; flex-wrap: wrap; gap: 8px 6px; align-items: flex-end; margin-top: 12px; }
  .slot-gap { width: 16px; }
  .slot { display: flex; flex-direction: column; align-items: center; gap: 3px; }
  .slot-box { width: 34px; height: 38px; border-bottom: 2px solid #2f3746; display: flex; align-items: center; justify-content: center; font-family: ui-monospace, Menlo, monospace; font-size: 18px; font-weight: 700; background: #f8f9fa; border-radius: 4px 4px 0 0; color: #0f131a; }
  .slot-box.filled { border-bottom-color: #1e40af; color: #1e40af; background: #eef2ff; }
  .slot-num { font-family: ui-monospace, Menlo, monospace; font-size: 11px; font-weight: 600; color: #2f3746; }
  .victory { background: #f0fdfa; border: 1px solid #5eead4; color: #0d625b; padding: 14px 18px; border-radius: 10px; margin-top: 16px; font-weight: 700; }
  .section-title { font-size: 13px; font-weight: 700; color: #0f131a; margin: 0 0 8px; }
</style>
</head>
<body>
<div class="wrap">
  <h1>${safeTitle}</h1>
  <div id="meta" class="meta"></div>
  ${safeNote ? `<div class="note">${safeNote}</div>` : ''}
  <div id="instructionsMount"></div>
  <div id="tabs" class="tabs"></div>
  <div class="card">
    <div class="toolbar">
      <button class="btn primary" id="hintBtn">Reveal One Number</button>
      <button class="btn" id="toggleLettersBtn">Toggle Corner Letters</button>
      <button class="btn" id="resetBtn">Reset Square</button>
    </div>
    <div class="grid-outer"><div id="gridMount"></div></div>
    <div id="bankMount"></div>
    <div id="victoryMount"></div>
  </div>
  <div class="card" id="scrambledCard" style="display:none">
    <div class="section-title" id="scrambledTitle">Scrambled Letters</div>
    <div id="scrambledMount" class="scrambled"></div>
  </div>
  <div class="card">
    <div class="section-title">Decoded Message (Write Each Letter Above Its Cell Number)</div>
    <div id="decodedMount" class="decoded"></div>
  </div>
</div>
<script>
const DATA = ${jsonSafe};
let partIdx = 0;
let showLetters = DATA.showLetterOverlay;
let selected = null;
const grids = DATA.parts.map(p => p.puzzle.map(row => row.slice()));

function render() {
  const part = DATA.parts[partIdx];
  const grid = grids[partIdx];
  const n = part.order;
  const target = part.magicConstant;

  const metaItems = [];
  if (DATA.parts.length > 1) metaItems.push('Part ' + (partIdx + 1) + ' of ' + DATA.parts.length);
  metaItems.push(n + ' × ' + n + ' grid');
  if (DATA.showMagicSum) metaItems.push('Magic sum ' + target);
  if (DATA.showDifficultyMeta) metaItems.push(part.emptyCount + ' empty · ' + part.tier);
  document.getElementById('meta').textContent = metaItems.join(' · ');

  const instEl = document.getElementById('instructionsMount');
  if (DATA.showInstructions) {
    instEl.innerHTML = '<div class="instructions">1. Complete the empty squares so every row, column, and main diagonal equals the same number. 2. Match each scrambled letter to its square cell (order: ' + DATA.readoutLabel.toLowerCase() + '). 3. Write each letter into the blank matching its cell number below.</div>';
  } else {
    instEl.innerHTML = '';
  }

  const tabsEl = document.getElementById('tabs');
  tabsEl.innerHTML = '';
  if (DATA.parts.length > 1) {
    DATA.parts.forEach((p, idx) => {
      const b = document.createElement('button');
      b.className = 'tab' + (idx === partIdx ? ' active' : '');
      b.textContent = 'Part ' + (idx + 1);
      b.onclick = () => { partIdx = idx; selected = null; render(); };
      tabsEl.appendChild(b);
    });
  }

  const counts = {};
  for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) {
    const v = grid[r][c];
    if (v !== null) counts[v] = (counts[v] || 0) + 1;
  }

  const mount = document.getElementById('gridMount');
  mount.innerHTML = '';
  const gw = document.createElement('div');
  gw.className = 'grid-wrap';
  gw.style.gridTemplateColumns = DATA.showMagicSum ? 'repeat(' + n + ', 62px) 54px' : 'repeat(' + n + ', 62px)';

  const lineSums = [];
  let allFilled = true;
  for (let r = 0; r < n; r++) {
    let rowSum = 0, rowFull = true;
    for (let c = 0; c < n; c++) {
      const val = grid[r][c];
      if (val === null) { rowFull = false; allFilled = false; } else rowSum += val;
      const cell = document.createElement('div');
      const isGiven = part.isGiven[r][c];
      const isDup = val !== null && counts[val] > 1;
      cell.className = 'cell' + (isGiven ? ' given' : '') + (isDup ? ' dup' : '') + (selected && selected[0]===r && selected[1]===c ? ' selected' : '');
      if (showLetters && part.letters[r][c]) {
        const sp = document.createElement('span');
        sp.className = 'corner';
        sp.textContent = part.letters[r][c];
        cell.appendChild(sp);
      }
      const inp = document.createElement('input');
      inp.type = 'text';
      inp.inputMode = 'numeric';
      inp.value = val !== null ? String(val) : '';
      inp.readOnly = isGiven;
      inp.onfocus = () => { selected = [r, c]; };
      inp.oninput = (e) => {
        const cleaned = e.target.value.replace(/[^0-9-]/g, '');
        if (cleaned === '' || cleaned === '-') { grid[r][c] = null; }
        else { grid[r][c] = parseInt(cleaned, 10); }
        render();
        const nextInputs = mount.querySelectorAll('input');
        const idx = r * n + c;
        if (nextInputs[idx]) nextInputs[idx].focus();
      };
      cell.appendChild(inp);
      gw.appendChild(cell);
    }
    if (rowFull) lineSums.push(rowSum);
    if (DATA.showMagicSum) {
      const pill = document.createElement('div');
      if (rowFull && rowSum === target) { pill.className = 'sum-pill exact'; pill.textContent = rowSum + ' ✓'; }
      else if (rowFull) { pill.className = 'sum-pill bad'; pill.textContent = String(rowSum); }
      else { pill.className = 'sum-pill'; pill.textContent = rowSum || '·'; }
      gw.appendChild(pill);
    }
  }

  for (let c = 0; c < n; c++) {
    let colSum = 0, colFull = true;
    for (let r = 0; r < n; r++) {
      const val = grid[r][c];
      if (val === null) colFull = false; else colSum += val;
    }
    if (colFull) lineSums.push(colSum);
    if (DATA.showMagicSum) {
      const pill = document.createElement('div');
      if (colFull && colSum === target) { pill.className = 'sum-pill exact'; pill.textContent = colSum + ' ✓'; }
      else if (colFull) { pill.className = 'sum-pill bad'; pill.textContent = String(colSum); }
      else { pill.className = 'sum-pill'; pill.textContent = colSum || '·'; }
      gw.appendChild(pill);
    }
  }

  const d1Full = part.puzzle.every((_, i) => grid[i][i] !== null);
  const d1Sum = part.puzzle.reduce((a, _, i) => a + (grid[i][i] || 0), 0);
  const d2Full = part.puzzle.every((_, i) => grid[i][n - 1 - i] !== null);
  const d2Sum = part.puzzle.reduce((a, _, i) => a + (grid[i][n - 1 - i] || 0), 0);
  if (d1Full) lineSums.push(d1Sum);
  if (d2Full) lineSums.push(d2Sum);
  if (DATA.showMagicSum) {
    const diagEl = document.createElement('div');
    diagEl.className = 'sum-pill' + (d1Full && d2Full && d1Sum===target && d2Sum===target ? ' exact' : '');
    diagEl.style.fontSize = '11px';
    diagEl.textContent = '↘' + d1Sum + ' ↙' + d2Sum;
    gw.appendChild(diagEl);
  }

  const hasDups = Object.values(counts).some(c => c > 1);
  const allOk = allFilled && !hasDups && lineSums.length === (n * 2 + 2) && lineSums.every(s => s === target);

  mount.appendChild(gw);

  const bankEl = document.getElementById('bankMount');
  bankEl.innerHTML = '';
  if (DATA.showNumberBank) {
    const row = document.createElement('div');
    row.className = 'bank';
    part.numberBank.forEach(num => {
      const chip = document.createElement('button');
      chip.className = 'num-chip' + (counts[num] ? ' used' : '');
      chip.textContent = String(num);
      chip.onclick = () => {
        if (selected && !part.isGiven[selected[0]][selected[1]]) {
          grid[selected[0]][selected[1]] = num;
          render();
        }
      };
      row.appendChild(chip);
    });
    bankEl.appendChild(row);
  }

  const sCard = document.getElementById('scrambledCard');
  sCard.style.display = DATA.showScrambledList ? 'block' : 'none';
  if (DATA.showScrambledList) {
    document.getElementById('scrambledTitle').textContent = 'Scrambled Letters (' + DATA.readoutLabel + ')';
    const sMount = document.getElementById('scrambledMount');
    sMount.innerHTML = '';
    part.scrambled.forEach(tok => {
      const el = document.createElement('span');
      el.className = 'tok';
      el.textContent = tok.coordLabel + ': ' + (tok.char || '·');
      sMount.appendChild(el);
    });
  }

  const numToLetter = {};
  for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) {
    const v = grid[r][c];
    if (v !== null && counts[v] === 1 && !part.isPadding[r][c]) {
      numToLetter[v] = part.letters[r][c];
    }
  }
  const dMount = document.getElementById('decodedMount');
  dMount.innerHTML = '';
  part.slots.forEach(slot => {
    if (DATA.showWordBreaks && slot.spaceBefore) {
      const gap = document.createElement('span');
      gap.className = 'slot-gap';
      dMount.appendChild(gap);
    }
    const wrap = document.createElement('div');
    wrap.className = 'slot';
    const box = document.createElement('div');
    const ch = numToLetter[slot.magicNumber] || '';
    box.className = 'slot-box' + (ch ? ' filled' : '');
    box.textContent = ch;
    const lbl = document.createElement('div');
    lbl.className = 'slot-num';
    lbl.textContent = String(slot.magicNumber);
    wrap.appendChild(box);
    wrap.appendChild(lbl);
    dMount.appendChild(wrap);
  });

  const vEl = document.getElementById('victoryMount');
  if (allOk) {
    vEl.innerHTML = '<div class="victory">Magic square solved! Magic sum: ' + target + ' · Message: ' + part.slots.map(s => (s.spaceBefore ? ' ' : '') + s.char + s.punctuationAfter).join('') + '</div>';
  } else {
    vEl.innerHTML = '';
  }
}

document.getElementById('hintBtn').onclick = () => {
  const part = DATA.parts[partIdx];
  const grid = grids[partIdx];
  for (let r = 0; r < part.order; r++) {
    for (let c = 0; c < part.order; c++) {
      if (grid[r][c] === null || grid[r][c] !== part.solution[r][c]) {
        grid[r][c] = part.solution[r][c];
        render();
        return;
      }
    }
  }
};
document.getElementById('toggleLettersBtn').onclick = () => { showLetters = !showLetters; render(); };
document.getElementById('resetBtn').onclick = () => {
  grids[partIdx] = DATA.parts[partIdx].puzzle.map(r => r.slice());
  render();
};
render();
</script>
</body>
</html>`;
}
