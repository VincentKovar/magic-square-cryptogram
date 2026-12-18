import {
  DIFFICULTY_PRESETS,
  type CharacterMode,
  type DecodedSlot,
  type GeneratedPuzzle,
  type GivenBias,
  type MagicSquarePart,
  type PuzzleConfig,
  type ScrambledToken,
  type SolvabilityStats,
  type SymmetryTransform,
} from '../types/puzzle';
import {
  ALL_SYMMETRIES,
  applyDistribution,
  applyMessageVariation,
  computeMagicConstant,
  createRng,
  generateBaseMagicSquare,
  getCoordLabel,
  getReadoutCoords,
  hashString,
} from './magicSquare';

interface NormalizedChar {
  char: string;
  spaceBefore: boolean;
  punctuationAfter: string;
}

/**
 * Parse raw message into encodable tokens with preserved word-break & trailing punctuation hints.
 */
export function parseMessageTokens(
  rawMessage: string,
  characterMode: CharacterMode
): NormalizedChar[] {
  const cleaned = rawMessage.replace(/\r\n/g, '\n').replace(/\s+/g, ' ').trim();
  if (!cleaned) return [];

  const tokens: NormalizedChar[] = [];
  let pendingSpace = false;

  const isAllowed = (ch: string): boolean => {
    if (characterMode === 'letters') return /^[A-Za-z]$/.test(ch);
    if (characterMode === 'alphanumeric') return /^[A-Za-z0-9]$/.test(ch);
    return ch !== ' ' && ch !== '\t' && ch !== '\n';
  };

  for (let i = 0; i < cleaned.length; i++) {
    const ch = cleaned[i];
    if (ch === ' ') {
      pendingSpace = true;
      continue;
    }

    if (isAllowed(ch)) {
      const normalized = characterMode === 'all_visible' ? ch : ch.toUpperCase();
      tokens.push({
        char: normalized,
        spaceBefore: tokens.length > 0 && pendingSpace,
        punctuationAfter: '',
      });
      pendingSpace = false;
    } else if (tokens.length > 0 && !pendingSpace) {
      // Attach punctuation directly to the previous token as a reading hint
      tokens[tokens.length - 1].punctuationAfter += ch;
    }
  }

  return tokens;
}

/**
 * Split tokens into segments of at most `capacity` tokens.
 * Prefers splitting cleanly at word boundaries when possible.
 */
function splitTokensIntoSegments(
  tokens: NormalizedChar[],
  capacity: number,
  allowMultiSquare: boolean
): NormalizedChar[][] {
  if (tokens.length === 0) return [[]];
  if (!allowMultiSquare) {
    return [tokens.slice(0, capacity)];
  }
  if (tokens.length <= capacity) {
    return [tokens];
  }

  const segments: NormalizedChar[][] = [];
  let start = 0;

  while (start < tokens.length) {
    const remaining = tokens.length - start;
    if (remaining <= capacity) {
      segments.push(tokens.slice(start));
      break;
    }

    // Look back from start + capacity for a word break so we avoid splitting words mid-word
    let splitAt = start + capacity;
    let foundWordBreak = -1;
    for (let i = start + capacity; i > start + Math.floor(capacity * 0.45); i--) {
      if (tokens[i]?.spaceBefore) {
        foundWordBreak = i;
        break;
      }
    }
    if (foundWordBreak !== -1) {
      splitAt = foundWordBreak;
    }

    const slice = tokens.slice(start, splitAt).map((t, idx) =>
      idx === 0 ? { ...t, spaceBefore: false } : t
    );
    segments.push(slice);
    start = splitAt;
  }

  return segments;
}

/**
 * Pick the smallest magic square order n >= 3 whose capacity n² fits `count`.
 */
export function chooseOrderForCount(
  count: number,
  gridSize: 'auto' | number,
  autoMaxOrder: number,
  allowMultiSquare: boolean
): number {
  if (gridSize !== 'auto') {
    return Math.min(10, Math.max(3, Math.floor(gridSize)));
  }

  const maxOrder = Math.min(10, Math.max(3, Math.floor(autoMaxOrder)));
  const minNeeded = Math.max(3, Math.ceil(Math.sqrt(Math.max(1, count))));

  if (!allowMultiSquare) {
    return Math.min(10, minNeeded);
  }

  if (minNeeded <= maxOrder) {
    return minNeeded;
  }

  // Long message in auto + multi-square mode: prefer fewer total squares first,
  // breaking ties by less unused padding waste.
  let bestOrder = maxOrder;
  let bestParts = Infinity;
  let bestWaste = Infinity;
  for (let o = 4; o <= maxOrder; o++) {
    const cap = o * o;
    const parts = Math.ceil(count / cap);
    const waste = parts * cap - count;
    if (parts < bestParts || (parts === bestParts && waste < bestWaste)) {
      bestParts = parts;
      bestWaste = waste;
      bestOrder = o;
    }
  }
  return bestOrder;
}

interface LineDef {
  cells: Array<[number, number]>;
}

function getAllLines(n: number): LineDef[] {
  const lines: LineDef[] = [];
  for (let r = 0; r < n; r++) {
    lines.push({ cells: Array.from({ length: n }, (_, c) => [r, c]) });
  }
  for (let c = 0; c < n; c++) {
    lines.push({ cells: Array.from({ length: n }, (_, r) => [r, c]) });
  }
  lines.push({ cells: Array.from({ length: n }, (_, i) => [i, i]) });
  lines.push({ cells: Array.from({ length: n }, (_, i) => [i, n - 1 - i]) });
  return lines;
}

/**
 * Analyze solvability using iterative single-unknown row/col/diagonal deduction.
 */
export function analyzeSolvability(
  puzzleGrid: (number | null)[][],
  order: number
): SolvabilityStats {
  const sim = puzzleGrid.map((row) => [...row]);
  const lines = getAllLines(order);
  const totalCells = order * order;

  let givenCount = 0;
  for (let r = 0; r < order; r++) {
    for (let c = 0; c < order; c++) {
      if (sim[r][c] !== null) givenCount++;
    }
  }
  const emptyCount = totalCells - givenCount;
  let linearSolvedCount = 0;
  let passes = 0;
  let progress = true;

  while (progress) {
    progress = false;
    passes++;
    for (const line of lines) {
      let nulls = 0;
      let nullPos: [number, number] | null = null;
      for (const [r, c] of line.cells) {
        if (sim[r][c] === null) {
          nulls++;
          nullPos = [r, c];
        }
      }
      if (nulls === 1 && nullPos) {
        sim[nullPos[0]][nullPos[1]] = 1; // value placeholder for logical fill
        linearSolvedCount++;
        progress = true;
      }
    }
  }

  const maxPasses = Math.max(0, passes - 1);
  const emptyPercent = totalCells > 0 ? Math.round((emptyCount / totalCells) * 100) : 0;
  const fullyLinearSolvable = linearSolvedCount === emptyCount;

  let deductionTier: SolvabilityStats['deductionTier'] = 'Straightforward';
  if (emptyPercent >= 62) {
    deductionTier = 'Expert';
  } else if (emptyPercent >= 54) {
    deductionTier = 'Challenging';
  } else if (emptyPercent >= 38) {
    deductionTier = 'Moderate';
  }

  return {
    totalCells,
    givenCount,
    emptyCount,
    emptyPercent,
    linearSolvedCount,
    fullyLinearSolvable,
    deductionTier,
    maxPasses,
  };
}

/**
 * Find the next single-unknown solvable line (useful for Tier 1 Hints).
 */
export function findHintLine(
  currentGrid: (number | null)[][],
  order: number
): { label: string; cells: Array<[number, number]>; missingCount: number } | null {
  const candidates: Array<{ label: string; cells: Array<[number, number]>; missingCount: number }> = [];

  for (let r = 0; r < order; r++) {
    const cells = Array.from({ length: order }, (_, c) => [r, c] as [number, number]);
    const missingCount = cells.filter(([rr, cc]) => currentGrid[rr][cc] === null).length;
    if (missingCount > 0) candidates.push({ label: `Row ${r + 1}`, cells, missingCount });
  }
  for (let c = 0; c < order; c++) {
    const cells = Array.from({ length: order }, (_, r) => [r, c] as [number, number]);
    const missingCount = cells.filter(([rr, cc]) => currentGrid[rr][cc] === null).length;
    if (missingCount > 0) candidates.push({ label: `Column ${c + 1}`, cells, missingCount });
  }
  const d1 = Array.from({ length: order }, (_, i) => [i, i] as [number, number]);
  const d1Missing = d1.filter(([rr, cc]) => currentGrid[rr][cc] === null).length;
  if (d1Missing > 0) candidates.push({ label: 'Main diagonal', cells: d1, missingCount: d1Missing });

  const d2 = Array.from({ length: order }, (_, i) => [i, order - 1 - i] as [number, number]);
  const d2Missing = d2.filter(([rr, cc]) => currentGrid[rr][cc] === null).length;
  if (d2Missing > 0) candidates.push({ label: 'Anti-diagonal', cells: d2, missingCount: d2Missing });

  if (candidates.length === 0) return null;
  candidates.sort((a, b) => a.missingCount - b.missingCount);
  return candidates[0];
}

/**
 * Score cell removal priority based on givenBias (higher score = remove earlier).
 */
function cellRemovalWeight(
  r: number,
  c: number,
  n: number,
  bias: GivenBias,
  rng: () => number
): number {
  const isEdge = r === 0 || c === 0 || r === n - 1 || c === n - 1;
  const isDiag = r === c || r + c === n - 1;
  const centerDist = Math.abs(r - (n - 1) / 2) + Math.abs(c - (n - 1) / 2);
  const maxDist = Math.max(1, n - 1);
  const normCenter = 1 - centerDist / maxDist; // 1 at center, 0 at corners

  let bonus = 0;
  if (bias === 'edges') {
    // Keep edges given -> remove interior cells first
    bonus = isEdge ? -1.2 : 1.0;
  } else if (bias === 'center') {
    // Keep center given -> remove outer cells first
    bonus = (1 - normCenter) * 1.4;
  } else if (bias === 'diagonals') {
    // Keep diagonals given -> remove non-diagonal cells first
    bonus = isDiag ? -1.3 : 1.0;
  }
  return rng() + bonus;
}

/**
 * Carves empty cells from a solved magic square while honoring difficulty, bias, and solvability.
 */
function carvePuzzleGrid(
  solution: number[][],
  targetFraction: number,
  bias: GivenBias,
  preferLinear: boolean,
  rng: () => number
): { puzzle: (number | null)[][]; isGiven: boolean[][] } {
  const n = solution.length;
  const total = n * n;
  const clampedFraction = Math.min(0.75, Math.max(0.1, targetFraction));
  const targetEmpty = Math.min(total - 2, Math.max(1, Math.round(total * clampedFraction)));

  const puzzle: (number | null)[][] = solution.map((row) => [...row]);
  const isGiven: boolean[][] = Array.from({ length: n }, () => Array(n).fill(true));

  const coords: Array<{ r: number; c: number; weight: number }> = [];
  for (let r = 0; r < n; r++) {
    for (let c = 0; c < n; c++) {
      coords.push({ r, c, weight: cellRemovalWeight(r, c, n, bias, rng) });
    }
  }
  coords.sort((a, b) => b.weight - a.weight);

  let removed = 0;

  // Pass 1: remove cells while preserving full linear solvability (feels crisp & logical)
  if (preferLinear) {
    for (const { r, c } of coords) {
      if (removed >= targetEmpty) break;
      const prev = puzzle[r][c];
      puzzle[r][c] = null;
      const stats = analyzeSolvability(puzzle, n);
      if (stats.fullyLinearSolvable) {
        isGiven[r][c] = false;
        removed++;
      } else {
        puzzle[r][c] = prev;
      }
    }
  }

  // Pass 2: if targetEmpty is still not reached (e.g., Medium/Hard), pick cells whose removal
  // preserves the highest linear solvability while keeping every row & col with at least 1 clue.
  while (removed < targetEmpty) {
    const candidates = coords.filter(({ r, c }) => {
      if (puzzle[r][c] === null) return false;
      const rowGivens = puzzle[r].filter((v) => v !== null).length;
      const colGivens = puzzle.reduce((acc, row) => acc + (row[c] !== null ? 1 : 0), 0);
      return rowGivens > 1 && colGivens > 1;
    });
    if (candidates.length === 0) break;

    let bestCand = candidates[0];
    let bestLinear = -1;
    // Evaluate up to 16 top-weighted candidates for speed
    const pool = candidates.slice(0, 16);
    for (const cand of pool) {
      const prev = puzzle[cand.r][cand.c];
      puzzle[cand.r][cand.c] = null;
      const stats = analyzeSolvability(puzzle, n);
      puzzle[cand.r][cand.c] = prev;
      if (stats.linearSolvedCount > bestLinear) {
        bestLinear = stats.linearSolvedCount;
        bestCand = cand;
      }
    }
    puzzle[bestCand.r][bestCand.c] = null;
    isGiven[bestCand.r][bestCand.c] = false;
    removed++;
  }

  // Pass 3: last resort for extreme custom densities
  if (removed < targetEmpty) {
    const remaining = coords.filter(({ r, c }) => puzzle[r][c] !== null);
    for (const { r, c } of remaining) {
      if (removed >= targetEmpty) break;
      puzzle[r][c] = null;
      isGiven[r][c] = false;
      removed++;
    }
  }

  return { puzzle, isGiven };
}

function getEffectiveEmptyFraction(config: PuzzleConfig): number {
  if (config.difficulty === 'custom') {
    return config.emptyFraction;
  }
  return DIFFICULTY_PRESETS[config.difficulty].fraction;
}

/**
 * Generates a complete magic square cipher puzzle from the provided config.
 */
export function generatePuzzle(config: PuzzleConfig): GeneratedPuzzle {
  const safeStart = Number.isFinite(config.startValue) ? Math.round(config.startValue) : 1;
  const safeStep = Number.isFinite(config.stepValue) && config.stepValue !== 0 ? Math.round(config.stepValue) : 1;

  const rawTokens = parseMessageTokens(config.message, config.characterMode);
  const fallbackMessage = rawTokens.length > 0 ? config.message : 'HELLO WORLD';
  const tokens = rawTokens.length > 0 ? rawTokens : parseMessageTokens(fallbackMessage, 'letters');

  const seed = hashString(`${fallbackMessage}::${config.seedOffset}::${config.gridSize}::${safeStart}:${safeStep}`);
  const rng = createRng(seed);

  const chosenOrder = chooseOrderForCount(
    tokens.length,
    config.gridSize,
    config.autoMaxOrder,
    config.allowMultiSquare
  );
  const capacity = chosenOrder * chosenOrder;

  const segments = splitTokensIntoSegments(tokens, capacity, config.allowMultiSquare);
  const emptyFraction = getEffectiveEmptyFraction(config);
  const preferLinear = config.difficulty === 'easy' || config.difficulty === 'medium' || (config.difficulty === 'custom' && emptyFraction <= 0.55);

  const fillerAlphabet = 'XQZJVK';
  const parts: MagicSquarePart[] = segments.map((segTokens, partIndex) => {
    const partRng = createRng(hashString(`${seed}:part:${partIndex}`));
    const baseSquare = generateBaseMagicSquare(chosenOrder);

    const sym: SymmetryTransform =
      config.symmetry === 'auto'
        ? ALL_SYMMETRIES[Math.floor(partRng() * ALL_SYMMETRIES.length)]
        : config.symmetry;

    const invertComplement = config.symmetry === 'auto' && partRng() > 0.5;
    const ranks = applyMessageVariation(baseSquare, sym, invertComplement);
    const solution = applyDistribution(ranks, safeStart, safeStep);
    const magicConstant = computeMagicConstant(chosenOrder, safeStart, safeStep);

    const { puzzle, isGiven } = carvePuzzleGrid(
      solution,
      emptyFraction,
      config.givenBias,
      preferLinear,
      partRng
    );

    const letters: string[][] = Array.from({ length: chosenOrder }, () => Array(chosenOrder).fill(''));
    const isPadding: boolean[][] = Array.from({ length: chosenOrder }, () => Array(chosenOrder).fill(false));

    // Build lookup map: rank (1..n^2) -> cell coordinates
    const rankToCoord = new Map<number, { row: number; col: number }>();
    for (let r = 0; r < chosenOrder; r++) {
      for (let c = 0; c < chosenOrder; c++) {
        rankToCoord.set(ranks[r][c], { row: r, col: c });
      }
    }

    const readoutCoords = getReadoutCoords(chosenOrder, config.readoutOrder);
    const coordToReadoutIndex = new Map<string, number>();
    readoutCoords.forEach(({ row, col }, idx) => {
      coordToReadoutIndex.set(`${row},${col}`, idx);
    });

    const slots: DecodedSlot[] = [];

    for (let rank = 1; rank <= capacity; rank++) {
      const coord = rankToCoord.get(rank)!;
      const readoutIndex = coordToReadoutIndex.get(`${coord.row},${coord.col}`) ?? 0;
      const magicNumber = solution[coord.row][coord.col];

      if (rank - 1 < segTokens.length) {
        const tok = segTokens[rank - 1];
        letters[coord.row][coord.col] = tok.char;
        isPadding[coord.row][coord.col] = false;
        slots.push({
          slotIndex: rank - 1,
          rank,
          magicNumber,
          char: tok.char,
          isPadding: false,
          row: coord.row,
          col: coord.col,
          readoutIndex,
          spaceBefore: config.showWordBreaks && tok.spaceBefore,
          punctuationAfter: config.showWordBreaks ? tok.punctuationAfter : '',
        });
      } else {
        // Unused cell padding
        let padChar = '';
        if (config.paddingMode === 'filler_x') {
          padChar = 'X';
        } else if (config.paddingMode === 'filler_random') {
          padChar = fillerAlphabet[Math.floor(partRng() * fillerAlphabet.length)];
        }
        letters[coord.row][coord.col] = padChar;
        isPadding[coord.row][coord.col] = true;
        slots.push({
          slotIndex: rank - 1,
          rank,
          magicNumber,
          char: padChar,
          isPadding: true,
          row: coord.row,
          col: coord.col,
          readoutIndex,
          spaceBefore: false,
          punctuationAfter: '',
        });
      }
    }

    const scrambled: ScrambledToken[] = readoutCoords.map(({ row, col }, idx) => ({
      readoutIndex: idx,
      row,
      col,
      char: letters[row][col],
      isPadding: isPadding[row][col],
      coordLabel: getCoordLabel(row, col),
      magicNumber: solution[row][col],
      rank: ranks[row][col],
    }));

    const numberBank = Array.from({ length: capacity }, (_, i) => safeStart + safeStep * i).sort(
      (a, b) => a - b
    );

    const segmentText = segTokens.map((t) => t.char).join('');
    const segmentDisplay = segTokens
      .map((t) => `${t.spaceBefore && config.showWordBreaks ? ' ' : ''}${t.char}${config.showWordBreaks ? t.punctuationAfter : ''}`)
      .join('');

    const solvability = analyzeSolvability(puzzle, chosenOrder);

    return {
      partIndex,
      totalParts: segments.length,
      order: chosenOrder,
      magicConstant,
      solution,
      puzzle,
      isGiven,
      ranks,
      letters,
      isPadding,
      numberBank,
      scrambled,
      slots,
      segmentText,
      segmentDisplay,
      appliedSymmetry: sym,
      solvability,
    };
  });

  const decodedSummary = parts.map((p) => p.segmentDisplay).join(' ');
  const totalEncodedChars = parts.reduce((acc, p) => acc + p.segmentText.length, 0);

  return {
    id: `sq-${seed.toString(36)}-${Math.floor(rng() * 1000).toString(36)}`,
    createdAt: new Date().toISOString(),
    config: {
      ...config,
      startValue: safeStart,
      stepValue: safeStep,
      emptyFraction,
    },
    parts,
    decodedSummary,
    totalEncodedChars,
    seed,
  };
}

export interface LineCheckResult {
  sum: number;
  filled: number;
  total: number;
  status: 'empty' | 'incomplete' | 'exact' | 'low' | 'high';
}

export function evaluateGridSums(
  grid: (number | null)[][],
  order: number,
  targetSum: number
): {
  rows: LineCheckResult[];
  cols: LineCheckResult[];
  diagMain: LineCheckResult;
  diagAnti: LineCheckResult;
  duplicates: Set<string>;
  allExact: boolean;
  emptyCells: number;
} {
  const classify = (vals: (number | null)[]): LineCheckResult => {
    let sum = 0;
    let filled = 0;
    for (const v of vals) {
      if (v !== null && Number.isFinite(v)) {
        sum += v;
        filled++;
      }
    }
    const total = vals.length;
    if (filled === 0) return { sum: 0, filled, total, status: 'empty' };
    if (filled < total) return { sum, filled, total, status: 'incomplete' };
    if (sum === targetSum) return { sum, filled, total, status: 'exact' };
    return { sum, filled, total, status: sum < targetSum ? 'low' : 'high' };
  };

  const rows: LineCheckResult[] = [];
  const cols: LineCheckResult[] = [];
  for (let i = 0; i < order; i++) {
    rows.push(classify(grid[i]));
    cols.push(classify(grid.map((row) => row[i])));
  }
  const diagMain = classify(Array.from({ length: order }, (_, i) => grid[i][i]));
  const diagAnti = classify(Array.from({ length: order }, (_, i) => grid[i][order - 1 - i]));

  const valueLocations = new Map<number, string[]>();
  let emptyCells = 0;
  for (let r = 0; r < order; r++) {
    for (let c = 0; c < order; c++) {
      const v = grid[r][c];
      if (v === null) {
        emptyCells++;
      } else {
        const list = valueLocations.get(v) ?? [];
        list.push(`${r},${c}`);
        valueLocations.set(v, list);
      }
    }
  }

  const duplicates = new Set<string>();
  for (const locs of valueLocations.values()) {
    if (locs.length > 1) {
      for (const key of locs) duplicates.add(key);
    }
  }

  const allExact =
    emptyCells === 0 &&
    duplicates.size === 0 &&
    rows.every((l) => l.status === 'exact') &&
    cols.every((l) => l.status === 'exact') &&
    diagMain.status === 'exact' &&
    diagAnti.status === 'exact';

  return { rows, cols, diagMain, diagAnti, duplicates, allExact, emptyCells };
}

export function getDecodedPreviewForPart(
  part: MagicSquarePart,
  currentGrid: (number | null)[][],
  manualLetters: Record<number, string> = {},
  autoMap = true
): Array<{ slot: DecodedSlot; displayChar: string; source: 'empty' | 'mapped' | 'manual'; isCorrect: boolean }> {
  // Build lookup: magicNumber -> { row, col } from user's current grid entries
  const userNumToChar = new Map<number, string>();
  const seenNumbers = new Map<number, number>();
  for (let r = 0; r < part.order; r++) {
    for (let c = 0; c < part.order; c++) {
      const v = currentGrid[r][c];
      if (v !== null) {
        seenNumbers.set(v, (seenNumbers.get(v) ?? 0) + 1);
      }
    }
  }
  for (let r = 0; r < part.order; r++) {
    for (let c = 0; c < part.order; c++) {
      const v = currentGrid[r][c];
      if (v !== null && seenNumbers.get(v) === 1 && !part.isPadding[r][c]) {
        userNumToChar.set(v, part.letters[r][c]);
      }
    }
  }

  return part.slots.map((slot) => {
    const manual = manualLetters[slot.slotIndex];
    if (manual !== undefined && manual !== '') {
      return {
        slot,
        displayChar: manual,
        source: 'manual' as const,
        isCorrect: manual.toUpperCase() === slot.char.toUpperCase(),
      };
    }
    if (autoMap && !slot.isPadding) {
      const mapped = userNumToChar.get(slot.magicNumber);
      if (mapped !== undefined) {
        return {
          slot,
          displayChar: mapped,
          source: 'mapped' as const,
          isCorrect: mapped.toUpperCase() === slot.char.toUpperCase(),
        };
      }
    }
    return {
      slot,
      displayChar: '',
      source: 'empty' as const,
      isCorrect: false,
    };
  });
}
