import type { PuzzleConfig, SavedPuzzle } from '../types/puzzle';

const LIBRARY_KEY = 'squarecipher_library_v1';
const PREFS_KEY = 'squarecipher_prefs_v1';

export interface UserPrefs {
  muted: boolean;
  showLetterOverlay: boolean;
  showLiveSums: boolean;
  autoMapLetters: boolean;
}

export const DEFAULT_PREFS: UserPrefs = {
  muted: false,
  showLetterOverlay: true,
  showLiveSums: true,
  autoMapLetters: true,
};

export const STARTER_PUZZLES: SavedPuzzle[] = [
  {
    id: 'starter-clocktower',
    title: 'The Midnight Rendezvous',
    updatedAt: '2026-12-01T10:00:00.000Z',
    config: {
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
    },
  },
  {
    id: 'starter-library-key',
    title: 'Key Under the Compass',
    updatedAt: '2026-12-01T09:00:00.000Z',
    config: {
      title: 'Key Under the Compass',
      creatorNote: 'A crisp 3×3 starter cipher using odd numbers. Notice how every line balances cleanly.',
      message: 'OPEN SAFE',
      gridSize: 3,
      autoMaxOrder: 5,
      allowMultiSquare: true,
      difficulty: 'medium',
      emptyFraction: 0.45,
      startValue: 1,
      stepValue: 2,
      readoutOrder: 'row',
      givenBias: 'balanced',
      paddingMode: 'blank',
      characterMode: 'letters',
      showWordBreaks: true,
      seedOffset: 1,
      symmetry: 'auto',
    },
  },
  {
    id: 'starter-long-dispatch',
    title: 'Harbor Dispatch (Multi-Square)',
    updatedAt: '2026-12-01T08:00:00.000Z',
    config: {
      title: 'Harbor Dispatch',
      creatorNote: 'A longer secret message split across two chained 5×5 magic squares so each grid stays fair and solvable.',
      message: 'ARRIVE AT PIER SEVEN BEFORE FOG LIFTS AND BRING THE BRASS LANTERN',
      gridSize: 5,
      autoMaxOrder: 5,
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
    },
  },
];

export function loadLibrary(): SavedPuzzle[] {
  try {
    const raw = window.localStorage.getItem(LIBRARY_KEY);
    if (!raw) return STARTER_PUZZLES;
    const parsed = JSON.parse(raw) as SavedPuzzle[];
    if (!Array.isArray(parsed) || parsed.length === 0) return STARTER_PUZZLES;
    return parsed;
  } catch {
    return STARTER_PUZZLES;
  }
}

export function saveLibrary(items: SavedPuzzle[]): void {
  try {
    window.localStorage.setItem(LIBRARY_KEY, JSON.stringify(items));
  } catch {
    // Ignore storage quota errors
  }
}

export function upsertSavedPuzzle(config: PuzzleConfig, existingId?: string): SavedPuzzle[] {
  const current = loadLibrary();
  const now = new Date().toISOString();
  const id = existingId || `saved-${Date.now().toString(36)}`;
  const entry: SavedPuzzle = {
    id,
    title: config.title.trim() || 'Untitled Puzzle',
    updatedAt: now,
    config: { ...config },
  };
  const next = [entry, ...current.filter((item) => item.id !== id)];
  saveLibrary(next);
  return next;
}

export function deleteSavedPuzzle(id: string): SavedPuzzle[] {
  const next = loadLibrary().filter((item) => item.id !== id);
  saveLibrary(next);
  return next;
}

export function loadPrefs(): UserPrefs {
  try {
    const raw = window.localStorage.getItem(PREFS_KEY);
    if (!raw) return DEFAULT_PREFS;
    return { ...DEFAULT_PREFS, ...(JSON.parse(raw) as Partial<UserPrefs>) };
  } catch {
    return DEFAULT_PREFS;
  }
}

export function savePrefs(prefs: UserPrefs): void {
  try {
    window.localStorage.setItem(PREFS_KEY, JSON.stringify(prefs));
  } catch {
    // Ignore storage quota errors
  }
}
