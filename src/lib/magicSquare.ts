import type { ReadoutOrder, SymmetryTransform } from '../types/puzzle';

/**
 * Deterministic 32-bit hash (FNV-1a variant) from string input.
 */
export function hashString(input: string): number {
  let hash = 2166136261;
  for (let i = 0; i < input.length; i++) {
    hash ^= input.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

/**
 * Deterministic PRNG (Mulberry32).
 */
export function createRng(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Generate a standard odd-order magic square (n = 3, 5, 7, 9, ...)
 * using the Siamese (De la Loubère) method.
 */
function generateOddMagicSquare(n: number): number[][] {
  const grid: number[][] = Array.from({ length: n }, () => Array(n).fill(0));
  let r = 0;
  let c = Math.floor(n / 2);

  for (let num = 1; num <= n * n; num++) {
    grid[r][c] = num;
    const nextR = (r - 1 + n) % n;
    const nextC = (c + 1) % n;
    if (grid[nextR][nextC] !== 0) {
      r = (r + 1) % n;
    } else {
      r = nextR;
      c = nextC;
    }
  }
  return grid;
}

/**
 * Generate a standard doubly-even magic square (n = 4, 8, 12, ...)
 * using the standard diagonal inversion rule.
 */
function generateDoublyEvenMagicSquare(n: number): number[][] {
  const grid: number[][] = Array.from({ length: n }, (_, r) =>
    Array.from({ length: n }, (_, c) => r * n + c + 1)
  );
  const max = n * n + 1;

  for (let r = 0; r < n; r++) {
    for (let c = 0; c < n; c++) {
      const rm = r % 4;
      const cm = c % 4;
      const onDiag = rm === cm || rm + cm === 3;
      if (onDiag) {
        grid[r][c] = max - grid[r][c];
      }
    }
  }
  return grid;
}

/**
 * Generate a standard singly-even magic square (n = 6, 10, 14, ...)
 * using Strachey's quadrant swap method.
 */
function generateSinglyEvenMagicSquare(n: number): number[][] {
  const half = n / 2;
  const sub = generateOddMagicSquare(half);
  const subSize = half * half;

  const grid: number[][] = Array.from({ length: n }, () => Array(n).fill(0));

  // Place quadrants: A (top-left), C (top-right), D (bottom-left), B (bottom-right)
  for (let r = 0; r < half; r++) {
    for (let c = 0; c < half; c++) {
      const v = sub[r][c];
      grid[r][c] = v; // A: 0
      grid[r + half][c + half] = v + subSize; // B: +subSize
      grid[r][c + half] = v + 2 * subSize; // C: +2*subSize
      grid[r + half][c] = v + 3 * subSize; // D: +3*subSize
    }
  }

  const k = (n - 2) / 4; // half = 2k + 1

  // Swap leftmost k columns between A and D (except center row uses shifted col)
  for (let r = 0; r < half; r++) {
    for (let c = 0; c < k; c++) {
      const colToSwap = r === k ? c + 1 : c;
      const tmp = grid[r][colToSwap];
      grid[r][colToSwap] = grid[r + half][colToSwap];
      grid[r + half][colToSwap] = tmp;
    }
  }

  // Swap rightmost (k - 1) columns between C and B
  for (let r = 0; r < half; r++) {
    for (let c = n - (k - 1); c < n; c++) {
      const tmp = grid[r][c];
      grid[r][c] = grid[r + half][c];
      grid[r + half][c] = tmp;
    }
  }

  return grid;
}

/**
 * Generates a base magic square of order n >= 3 with values 1..n².
 */
export function generateBaseMagicSquare(n: number): number[][] {
  const order = Math.max(3, Math.floor(n));
  if (order % 2 === 1) return generateOddMagicSquare(order);
  if (order % 4 === 0) return generateDoublyEvenMagicSquare(order);
  return generateSinglyEvenMagicSquare(order);
}

export const ALL_SYMMETRIES: SymmetryTransform[] = [
  'r0',
  'r90',
  'r180',
  'r270',
  'flip_h',
  'flip_v',
  'flip_diag',
  'flip_anti',
];

export function applySymmetry(grid: number[][], transform: SymmetryTransform): number[][] {
  const n = grid.length;
  const out: number[][] = Array.from({ length: n }, () => Array(n).fill(0));
  for (let r = 0; r < n; r++) {
    for (let c = 0; c < n; c++) {
      switch (transform) {
        case 'r0':
          out[r][c] = grid[r][c];
          break;
        case 'r90':
          out[c][n - 1 - r] = grid[r][c];
          break;
        case 'r180':
          out[n - 1 - r][n - 1 - c] = grid[r][c];
          break;
        case 'r270':
          out[n - 1 - c][r] = grid[r][c];
          break;
        case 'flip_h':
          out[r][n - 1 - c] = grid[r][c];
          break;
        case 'flip_v':
          out[n - 1 - r][c] = grid[r][c];
          break;
        case 'flip_diag':
          out[c][r] = grid[r][c];
          break;
        case 'flip_anti':
          out[n - 1 - c][n - 1 - r] = grid[r][c];
          break;
      }
    }
  }
  return out;
}

/**
 * For odd/even magic squares, also supports cyclic row/col shifts on pandiagonal squares,
 * or safe complementary inversion (n² + 1 - v) for extra uniqueness from the message seed.
 */
export function applyMessageVariation(
  grid: number[][],
  symmetry: SymmetryTransform,
  invertComplement: boolean
): number[][] {
  const n = grid.length;
  const transformed = applySymmetry(grid, symmetry);
  if (!invertComplement) return transformed;
  const maxPlusOne = n * n + 1;
  return transformed.map((row) => row.map((v) => maxPlusOne - v));
}

/**
 * Apply arithmetic progression mapping: rank r (1..n²) -> start + step * (r - 1).
 * Preserves the exact magic square property!
 */
export function applyDistribution(
  ranks: number[][],
  startValue: number,
  stepValue: number
): number[][] {
  return ranks.map((row) => row.map((r) => startValue + stepValue * (r - 1)));
}

/**
 * Compute exact magic constant for order n with progression (startValue, stepValue).
 */
export function computeMagicConstant(
  n: number,
  startValue: number,
  stepValue: number
): number {
  const baseSum = (n * (n * n + 1)) / 2;
  const minShift = (startValue - 1) * n;
  const scaled = (stepValue - 1) * (baseSum - n);
  return baseSum + minShift + scaled;
}

/**
 * Verify that a matrix is a valid magic square.
 */
export function verifyMagicSquare(grid: number[][], expectedSum: number): boolean {
  const n = grid.length;
  if (n < 3) return false;
  let d1 = 0;
  let d2 = 0;
  for (let i = 0; i < n; i++) {
    let rowSum = 0;
    let colSum = 0;
    for (let j = 0; j < n; j++) {
      rowSum += grid[i][j];
      colSum += grid[j][i];
    }
    if (rowSum !== expectedSum || colSum !== expectedSum) return false;
    d1 += grid[i][i];
    d2 += grid[i][n - 1 - i];
  }
  return d1 === expectedSum && d2 === expectedSum;
}

/**
 * Returns cell coordinates in the chosen readout order.
 */
export function getReadoutCoords(
  n: number,
  order: ReadoutOrder
): Array<{ row: number; col: number }> {
  const coords: Array<{ row: number; col: number }> = [];
  if (order === 'row') {
    for (let r = 0; r < n; r++) {
      for (let c = 0; c < n; c++) coords.push({ row: r, col: c });
    }
  } else if (order === 'column') {
    for (let c = 0; c < n; c++) {
      for (let r = 0; r < n; r++) coords.push({ row: r, col: c });
    }
  } else if (order === 'snake') {
    for (let r = 0; r < n; r++) {
      if (r % 2 === 0) {
        for (let c = 0; c < n; c++) coords.push({ row: r, col: c });
      } else {
        for (let c = n - 1; c >= 0; c--) coords.push({ row: r, col: c });
      }
    }
  } else {
    // spiral clockwise from top-left
    let top = 0;
    let bottom = n - 1;
    let left = 0;
    let right = n - 1;
    while (top <= bottom && left <= right) {
      for (let c = left; c <= right; c++) coords.push({ row: top, col: c });
      top++;
      for (let r = top; r <= bottom; r++) coords.push({ row: r, col: right });
      right--;
      if (top <= bottom) {
        for (let c = right; c >= left; c--) coords.push({ row: bottom, col: c });
        bottom--;
      }
      if (left <= right) {
        for (let r = bottom; r >= top; r--) coords.push({ row: r, col: left });
        left++;
      }
    }
  }
  return coords;
}

/**
 * Column label: 0 -> A, 1 -> B, ...
 */
export function colToLabel(col: number): string {
  return String.fromCharCode(65 + (col % 26));
}

export function getCoordLabel(row: number, col: number): string {
  return `${colToLabel(col)}${row + 1}`;
}

export function getReadoutLabel(order: ReadoutOrder): string {
  switch (order) {
    case 'row':
      return 'Row by row (left to right)';
    case 'column':
      return 'Column by column (top to bottom)';
    case 'snake':
      return 'Snake (alternating rows)';
    case 'spiral':
      return 'Spiral (clockwise inward)';
  }
}
