export type DifficultyPreset = 'easy' | 'medium' | 'hard' | 'custom';

export type ReadoutOrder = 'row' | 'column' | 'snake' | 'spiral';

export type GivenBias = 'balanced' | 'edges' | 'center' | 'diagonals';

export type PaddingMode = 'blank' | 'filler_x' | 'filler_random';

export type CharacterMode = 'letters' | 'alphanumeric' | 'all_visible';

export type SymmetryTransform =
  | 'r0'
  | 'r90'
  | 'r180'
  | 'r270'
  | 'flip_h'
  | 'flip_v'
  | 'flip_diag'
  | 'flip_anti';

export interface PuzzleConfig {
  title: string;
  creatorNote: string;
  message: string;
  /** 'auto' chooses the smallest practical square; numeric forces n×n (3..10) */
  gridSize: 'auto' | number;
  /** Max auto-fit square order before splitting into multiple chained squares */
  autoMaxOrder: number;
  /** If message exceeds grid capacity, split into multiple sequential squares */
  allowMultiSquare: boolean;
  difficulty: DifficultyPreset;
  /** 0.1 to 0.75 fraction of cells removed (used directly for 'custom') */
  emptyFraction: number;
  /** Arithmetic progression starting number (standard = 1) */
  startValue: number;
  /** Arithmetic progression common difference / step (standard = 1) */
  stepValue: number;
  /** Readout order used to produce the scrambled letter list from the grid */
  readoutOrder: ReadoutOrder;
  /** How empty cells are selected to stay given vs removed */
  givenBias: GivenBias;
  /** How unused cells (when message is shorter than grid capacity) are handled */
  paddingMode: PaddingMode;
  /** Which characters from the message are encoded */
  characterMode: CharacterMode;
  /** Preserve word-break spacing indicators in the decoded strip */
  showWordBreaks: boolean;
  /** Deterministic seed modifier (0 = derived purely from message text) */
  seedOffset: number;
  /** Symmetry transformation ('auto' derives from message hash) */
  symmetry: 'auto' | SymmetryTransform;
}

export interface DecodedSlot {
  /** 0-based slot index within this square's message segment */
  slotIndex: number;
  /** 1-based rank among filled slots (1..n^2) */
  rank: number;
  /** Actual magic square number assigned to this slot */
  magicNumber: number;
  /** Original character (uppercase if letters/alphanumeric) */
  char: string;
  /** Whether this slot is padding (unused cell) */
  isPadding: boolean;
  /** Row index in grid where this letter sits */
  row: number;
  /** Col index in grid where this letter sits */
  col: number;
  /** Index in the scrambled readout stream (0-based) */
  readoutIndex: number;
  /** True if a word break occurs immediately BEFORE this character */
  spaceBefore: boolean;
  /** Optional punctuation immediately following this character when showWordBreaks is true */
  punctuationAfter: string;
}

export interface ScrambledToken {
  /** 0-based index in the readout order */
  readoutIndex: number;
  /** Row in grid */
  row: number;
  /** Col in grid */
  col: number;
  /** The letter/character to place ('' if blank unused cell) */
  char: string;
  /** Whether this cell is an unused padding cell */
  isPadding: boolean;
  /** Coordinate label like 'A1', 'B2' */
  coordLabel: string;
  /** The true magic number of this cell (solution) */
  magicNumber: number;
  /** The 1-based message rank of this cell (solution) */
  rank: number;
}

export interface SolvabilityStats {
  totalCells: number;
  givenCount: number;
  emptyCount: number;
  emptyPercent: number;
  /** Number of empty cells immediately resolvable via single-unknown line deduction */
  linearSolvedCount: number;
  /** True if 100% solvable by iterating single-unknown row/col/diagonal sums alone */
  fullyLinearSolvable: boolean;
  /** Human-readable deduction rating */
  deductionTier: 'Straightforward' | 'Moderate' | 'Challenging' | 'Expert';
  /** Number of deduction passes required for linear steps */
  maxPasses: number;
}

export interface MagicSquarePart {
  partIndex: number;
  totalParts: number;
  order: number;
  magicConstant: number;
  /** Full solved magic square values [row][col] */
  solution: number[][];
  /** Initial puzzle grid [row][col]; null = empty cell for solver to fill */
  puzzle: (number | null)[][];
  /** Boolean mask [row][col]; true = fixed given clue */
  isGiven: boolean[][];
  /** 1..n^2 rank for each cell [row][col] */
  ranks: number[][];
  /** Character placed at each cell [row][col] */
  letters: string[][];
  /** Whether cell [row][col] is an unused padding cell */
  isPadding: boolean[][];
  /** Ascending list of all magic numbers in this square */
  numberBank: number[];
  /** Scrambled list of letters read out in config.readoutOrder */
  scrambled: ScrambledToken[];
  /** Message slots sorted by ascending rank (the answer order) */
  slots: DecodedSlot[];
  /** Segment plaintext (without padding) */
  segmentText: string;
  /** Segment formatted with spaces/punctuation for display */
  segmentDisplay: string;
  /** Symmetry applied to the base square */
  appliedSymmetry: SymmetryTransform;
  /** Solvability metrics */
  solvability: SolvabilityStats;
}

export interface GeneratedPuzzle {
  id: string;
  createdAt: string;
  config: PuzzleConfig;
  parts: MagicSquarePart[];
  /** Normalized full decoded message for display */
  decodedSummary: string;
  /** Total encoded characters (excluding padding) */
  totalEncodedChars: number;
  /** Hash seed derived from message */
  seed: number;
}

export interface PartSolveProgress {
  /** User-entered grid values [row][col] */
  grid: (number | null)[];
  /** Pencil candidate notes [row][col] */
  notes: number[][][];
  /** Manual letter overrides in decoded strip keyed by slotIndex */
  manualLetters: Record<number, string>;
  /** Revealed hint cells as "r,c" */
  revealedCells: string[];
  /** Whether this part's magic square is completely solved accurately */
  squareSolved: boolean;
  /** Whether this part's message is decoded accurately */
  messageSolved: boolean;
}

export interface SavedPuzzle {
  id: string;
  title: string;
  updatedAt: string;
  config: PuzzleConfig;
}

export interface ExportOptions {
  includeInstructions: boolean;
  includeMagicSum: boolean;
  includeDifficultyMeta: boolean;
  includeNumberBank: boolean;
  includeScrambledList: boolean;
  includeLetterOverlay: boolean;
  includeWordBreaks: boolean;
  includeAnswerKey: boolean;
  pageSize: 'letter' | 'a4';
  creatorLine: string;
}

export const DEFAULT_CONFIG: PuzzleConfig = {
  title: 'The Midnight Rendezvous',
  creatorNote: 'Fill every empty square so each row, column, and main diagonal equals the magic sum. Then use each cell’s number to order the scrambled letters.',
  message: 'MEET BY THE CLOCK TOWER',
  gridSize: 'auto',
  autoMaxOrder: 6,
  allowMultiSquare: true,
  difficulty: 'medium',
  emptyFraction: 0.48,
  startValue: 1,
  stepValue: 1,
  readoutOrder: 'row',
  givenBias: 'balanced',
  paddingMode: 'blank',
  characterMode: 'letters',
  showWordBreaks: true,
  seedOffset: 0,
  symmetry: 'auto',
};

export const DIFFICULTY_PRESETS: Record<
  Exclude<DifficultyPreset, 'custom'>,
  { label: string; fraction: number; description: string }
> = {
  easy: {
    label: 'Easy',
    fraction: 0.30,
    description: 'Around 30% missing · Straightforward sums',
  },
  medium: {
    label: 'Medium',
    fraction: 0.48,
    description: 'Around 48% missing · Balanced deduction',
  },
  hard: {
    label: 'Hard',
    fraction: 0.64,
    description: 'Around 64% missing · Deep logic required',
  },
};

export const NUMBER_PRESETS: Array<{
  label: string;
  startValue: number;
  stepValue: number;
  description: string;
}> = [
  { label: 'Standard (1, 2, 3...)', startValue: 1, stepValue: 1, description: 'Classic 1 to n²' },
  { label: 'Starts at 10', startValue: 10, stepValue: 1, description: 'Shifted +9 per cell' },
  { label: 'Odd numbers', startValue: 1, stepValue: 2, description: '1, 3, 5, 7...' },
  { label: 'Even numbers', startValue: 2, stepValue: 2, description: '2, 4, 6, 8...' },
  { label: 'Multiples of 5', startValue: 5, stepValue: 5, description: '5, 10, 15, 20...' },
  { label: 'Starts at 0', startValue: 0, stepValue: 1, description: '0 to n² − 1' },
];
