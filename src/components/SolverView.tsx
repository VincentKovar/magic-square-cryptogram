import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  Eraser,
  Lightbulb,
  Pencil,
  Redo2,
  RotateCcw,
  Undo2,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { getReadoutLabel } from '../lib/magicSquare';
import { getSolverInstructionsText } from '../lib/pdfExport';
import {
  evaluateGridSums,
  findHintLine,
  getDecodedPreviewForPart,
} from '../lib/puzzleEngine';
import {
  playEraseSound,
  playHintSound,
  playLineMatchSound,
  playPlaceSound,
  playVictorySound,
} from '../lib/sound';
import type { UserPrefs } from '../lib/storage';
import type { GeneratedPuzzle, MagicSquarePart } from '../types/puzzle';
import { MagicGrid } from './MagicGrid';

interface SolverViewProps {
  puzzle: GeneratedPuzzle;
  prefs: UserPrefs;
  onUpdatePrefs: (patch: Partial<UserPrefs>) => void;
  isSharedSolverMode?: boolean;
}

interface PartState {
  grid: (number | null)[][];
  notes: number[][][];
  manualLetters: Record<number, string>;
  revealedCells: string[];
  history: Array<(number | null)[][]>;
  future: Array<(number | null)[][]>;
}

function makeInitialPartState(part: MagicSquarePart): PartState {
  return {
    grid: part.puzzle.map((row) => [...row]),
    notes: Array.from({ length: part.order }, () =>
      Array.from({ length: part.order }, () => [] as number[])
    ),
    manualLetters: {},
    revealedCells: [],
    history: [],
    future: [],
  };
}

function cloneGrid(g: (number | null)[][]): (number | null)[][] {
  return g.map((row) => [...row]);
}

export function SolverView({
  puzzle,
  prefs,
  onUpdatePrefs,
  isSharedSolverMode = false,
}: SolverViewProps) {
  const [partIdx, setPartIdx] = useState(0);
  const [partStates, setPartStates] = useState<PartState[]>(() =>
    puzzle.parts.map(makeInitialPartState)
  );
  const [selectedCell, setSelectedCell] = useState<[number, number] | null>(null);
  const [hoverCell, setHoverCell] = useState<[number, number] | null>(null);
  const [hoverTokenCoord, setHoverTokenCoord] = useState<[number, number] | null>(null);
  const [notesMode, setNotesMode] = useState(false);
  const [showValidation, setShowValidation] = useState(false);
  const [hintStep, setHintStep] = useState(0);
  const [hintBanner, setHintBanner] = useState<string | null>(null);
  const [highlightedLineCells, setHighlightedLineCells] = useState<Set<string>>(new Set());
  const [hintsUsed, setHintsUsed] = useState(0);
  const [elapsedSec, setElapsedSec] = useState(0);
  const [timerStartedAt, setTimerStartedAt] = useState<number>(() => Date.now());
  const [showAnswerReveal, setShowAnswerReveal] = useState(false);

  const prevMatchedLinesRef = useRef<number>(0);
  const celebratedRef = useRef<boolean>(false);

  useEffect(() => {
    setPartStates(puzzle.parts.map(makeInitialPartState));
    setPartIdx(0);
    setSelectedCell(null);
    setShowValidation(false);
    setHintBanner(null);
    setHighlightedLineCells(new Set());
    setHintStep(0);
    setHintsUsed(0);
    setElapsedSec(0);
    setTimerStartedAt(Date.now());
    setShowAnswerReveal(false);
    prevMatchedLinesRef.current = 0;
    celebratedRef.current = false;
  }, [puzzle.id]);

  const safeIdx = Math.min(partIdx, Math.max(0, puzzle.parts.length - 1));
  const part = puzzle.parts[safeIdx];
  const state = partStates[safeIdx] ?? makeInitialPartState(part);

  const evaluation = useMemo(
    () => evaluateGridSums(state.grid, part.order, part.magicConstant),
    [state.grid, part.order, part.magicConstant]
  );

  const allPartsSolved = useMemo(() => {
    return puzzle.parts.every((p, idx) => {
      const ps = partStates[idx];
      if (!ps) return false;
      return evaluateGridSums(ps.grid, p.order, p.magicConstant).allExact;
    });
  }, [puzzle.parts, partStates]);

  useEffect(() => {
    if (allPartsSolved) return;
    const id = window.setInterval(() => {
      setElapsedSec(Math.floor((Date.now() - timerStartedAt) / 1000));
    }, 1000);
    return () => window.clearInterval(id);
  }, [timerStartedAt, allPartsSolved]);

  useEffect(() => {
    const matched =
      evaluation.rows.filter((l) => l.status === 'exact').length +
      evaluation.cols.filter((l) => l.status === 'exact').length +
      (evaluation.diagMain.status === 'exact' ? 1 : 0) +
      (evaluation.diagAnti.status === 'exact' ? 1 : 0);

    if (allPartsSolved && !celebratedRef.current) {
      celebratedRef.current = true;
      playVictorySound(prefs.muted);
    } else if (
      !isSharedSolverMode &&
      matched > prevMatchedLinesRef.current &&
      state.history.length > 0
    ) {
      playLineMatchSound(prefs.muted);
    }
    prevMatchedLinesRef.current = matched;
  }, [evaluation, allPartsSolved, prefs.muted, state.history.length, isSharedSolverMode]);

  const decodedSlots = useMemo(
    () => getDecodedPreviewForPart(part, state.grid, state.manualLetters, prefs.autoMapLetters),
    [part, state.grid, state.manualLetters, prefs.autoMapLetters]
  );

  const placedCounts = useMemo(() => {
    const counts = new Map<number, number>();
    for (let r = 0; r < part.order; r++) {
      for (let c = 0; c < part.order; c++) {
        const v = state.grid[r][c];
        if (v !== null) counts.set(v, (counts.get(v) ?? 0) + 1);
      }
    }
    return counts;
  }, [state.grid, part.order]);

  const updateCurrentPart = (updater: (prev: PartState) => PartState) => {
    setPartStates((prevAll) =>
      prevAll.map((ps, idx) => (idx === safeIdx ? updater(ps) : ps))
    );
  };

  const setCellValue = (r: number, c: number, value: number | null) => {
    if (part.isGiven[r][c]) return;
    setShowValidation(false);
    setHighlightedLineCells(new Set());
    setHintBanner(null);

    updateCurrentPart((prev) => {
      if (prev.grid[r][c] === value) return prev;
      const nextGrid = cloneGrid(prev.grid);
      nextGrid[r][c] = value;
      const nextNotes = prev.notes.map((row, ri) =>
        row.map((cell, ci) => (ri === r && ci === c && value !== null ? [] : cell))
      );
      return {
        ...prev,
        grid: nextGrid,
        notes: nextNotes,
        history: [...prev.history.slice(-40), cloneGrid(prev.grid)],
        future: [],
      };
    });

    if (value === null) playEraseSound(prefs.muted);
    else playPlaceSound(prefs.muted);
  };

  const toggleNoteValue = (r: number, c: number, value: number) => {
    if (part.isGiven[r][c]) return;
    if (state.grid[r][c] !== null) return;
    updateCurrentPart((prev) => {
      const nextNotes = prev.notes.map((row) => row.map((cell) => [...cell]));
      const existing = nextNotes[r][c];
      if (existing.includes(value)) {
        nextNotes[r][c] = existing.filter((v) => v !== value);
      } else {
        nextNotes[r][c] = [...existing, value].sort((a, b) => a - b);
      }
      return { ...prev, notes: nextNotes };
    });
    playPlaceSound(prefs.muted);
  };

  const handleBankClick = (num: number) => {
    if (!selectedCell) {
      for (let r = 0; r < part.order; r++) {
        for (let c = 0; c < part.order; c++) {
          if (!part.isGiven[r][c] && state.grid[r][c] === null) {
            setSelectedCell([r, c]);
            if (notesMode) toggleNoteValue(r, c, num);
            else setCellValue(r, c, num);
            return;
          }
        }
      }
      return;
    }
    const [r, c] = selectedCell;
    if (part.isGiven[r][c]) return;
    if (notesMode && state.grid[r][c] === null) {
      toggleNoteValue(r, c, num);
    } else {
      setCellValue(r, c, state.grid[r][c] === num ? null : num);
    }
  };

  const handleKeyNavigate = (r: number, c: number, key: string) => {
    const n = part.order;
    let nr = r;
    let nc = c;
    if (key === 'ArrowUp') nr = (r - 1 + n) % n;
    else if (key === 'ArrowDown') nr = (r + 1) % n;
    else if (key === 'ArrowLeft') nc = (c - 1 + n) % n;
    else if (key === 'ArrowRight' || key === 'Tab') {
      nc = (c + 1) % n;
      if (nc === 0) nr = (r + 1) % n;
    }
    setSelectedCell([nr, nc]);
  };

  const handleUndo = () => {
    if (state.history.length === 0) return;
    updateCurrentPart((prev) => {
      const previous = prev.history[prev.history.length - 1];
      return {
        ...prev,
        grid: previous,
        history: prev.history.slice(0, -1),
        future: [cloneGrid(prev.grid), ...prev.future.slice(0, 40)],
      };
    });
    playEraseSound(prefs.muted);
  };

  const handleRedo = () => {
    if (state.future.length === 0) return;
    updateCurrentPart((prev) => {
      const next = prev.future[0];
      return {
        ...prev,
        grid: next,
        history: [...prev.history, cloneGrid(prev.grid)],
        future: prev.future.slice(1),
      };
    });
    playPlaceSound(prefs.muted);
  };

  const handleHint = () => {
    if (evaluation.allExact) return;
    playHintSound(prefs.muted);
    setHintsUsed((h) => h + 1);

    if (hintStep === 0) {
      const line = findHintLine(state.grid, part.order);
      if (line) {
        const set = new Set(line.cells.map(([rr, cc]) => `${rr},${cc}`));
        setHighlightedLineCells(set);
        setHintBanner(
          line.missingCount === 1
            ? `Look at ${line.label} — only 1 number is missing.`
            : `Start with ${line.label} — it has ${line.missingCount} empty squares left.`
        );
        setHintStep(1);
        return;
      }
    }

    let target: [number, number] | null = null;
    if (
      selectedCell &&
      !part.isGiven[selectedCell[0]][selectedCell[1]] &&
      state.grid[selectedCell[0]][selectedCell[1]] !== part.solution[selectedCell[0]][selectedCell[1]]
    ) {
      target = selectedCell;
    } else {
      for (const key of highlightedLineCells) {
        const [rr, cc] = key.split(',').map(Number);
        if (!part.isGiven[rr][cc] && state.grid[rr][cc] !== part.solution[rr][cc]) {
          target = [rr, cc];
          break;
        }
      }
      if (!target) {
        for (let r = 0; r < part.order && !target; r++) {
          for (let c = 0; c < part.order && !target; c++) {
            if (!part.isGiven[r][c] && state.grid[r][c] !== part.solution[r][c]) {
              target = [r, c];
            }
          }
        }
      }
    }

    if (target) {
      const [tr, tc] = target;
      const correctVal = part.solution[tr][tc];
      updateCurrentPart((prev) => {
        const nextGrid = cloneGrid(prev.grid);
        nextGrid[tr][tc] = correctVal;
        return {
          ...prev,
          grid: nextGrid,
          revealedCells: prev.revealedCells.includes(`${tr},${tc}`)
            ? prev.revealedCells
            : [...prev.revealedCells, `${tr},${tc}`],
          history: [...prev.history.slice(-40), cloneGrid(prev.grid)],
          future: [],
        };
      });
      setSelectedCell([tr, tc]);
      setHintBanner(
        `Revealed ${correctVal}${part.letters[tr][tc] ? ` (letter ${part.letters[tr][tc]})` : ''}.`
      );
      setHighlightedLineCells(new Set());
      setHintStep(0);
    }
  };

  const handleResetPart = () => {
    setPartStates((prev) => prev.map((ps, idx) => (idx === safeIdx ? makeInitialPartState(part) : ps)));
    setShowValidation(false);
    setHintBanner(null);
    setHighlightedLineCells(new Set());
    setHintStep(0);
    setSelectedCell(null);
    setShowAnswerReveal(false);
  };

  const combinedHighlights = useMemo(() => {
    const out = new Set(highlightedLineCells);
    if (hoverTokenCoord) {
      out.add(`${hoverTokenCoord[0]},${hoverTokenCoord[1]}`);
    }
    return out;
  }, [highlightedLineCells, hoverTokenCoord]);

  const revealedSet = useMemo(() => new Set(state.revealedCells), [state.revealedCells]);

  const formatTime = (sec: number) => {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${m}:${String(s).padStart(2, '0')}`;
  };

  const totalMissingAcrossPuzzle = puzzle.parts.reduce((acc, p, idx) => {
    const ps = partStates[idx];
    if (!ps) return acc + p.solvability.emptyCount;
    let miss = 0;
    for (let r = 0; r < p.order; r++) {
      for (let c = 0; c < p.order; c++) {
        if (ps.grid[r][c] === null) miss++;
      }
    }
    return acc + miss;
  }, 0);

  return (
    <div className="max-w-[1280px] mx-auto px-5 sm:px-8 py-8 lg:py-10">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-4 mb-6">
        <div className="max-w-2xl">
          <h1 className="font-display text-3xl sm:text-4xl font-semibold tracking-tight text-[#0F131A] leading-tight">
            {puzzle.config.title.trim() || 'Magic Square Cipher'}
          </h1>
          <div className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1 text-sm font-medium text-[#2F3746] tabular-nums">
            <span>
              {part.order} × {part.order} grid
            </span>
            {!isSharedSolverMode && (
              <>
                <span aria-hidden="true">·</span>
                <span className="font-semibold text-[#0F131A]">
                  Magic sum {part.magicConstant}
                </span>
                <span aria-hidden="true">·</span>
                <span>{evaluation.emptyCells} empty left</span>
              </>
            )}
            <span aria-hidden="true">·</span>
            <span>{formatTime(elapsedSec)}</span>
            {hintsUsed > 0 && (
              <>
                <span aria-hidden="true">·</span>
                <span>
                  {hintsUsed} {hintsUsed === 1 ? 'hint' : 'hints'}
                </span>
              </>
            )}
          </div>
        </div>

        <button
          type="button"
          onClick={() => onUpdatePrefs({ muted: !prefs.muted })}
          className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-[#2F3746] hover:text-[#0F131A] bg-[#FFFFFF] border border-[#CBD2DC] rounded-lg cursor-pointer transition-colors whitespace-nowrap"
          aria-label={prefs.muted ? 'Unmute sound effects' : 'Mute sound effects'}
        >
          {prefs.muted ? (
            <VolumeX className="w-3.5 h-3.5" aria-hidden="true" />
          ) : (
            <Volume2 className="w-3.5 h-3.5" aria-hidden="true" />
          )}
          <span>{prefs.muted ? 'Sound Off' : 'Sound On'}</span>
        </button>
      </div>

      {puzzle.config.creatorNote.trim() && (
        <p className="mb-4 text-[15px] italic text-[#0F131A] max-w-3xl leading-relaxed">
          {puzzle.config.creatorNote}
        </p>
      )}

      {isSharedSolverMode && (
        <div className="mb-6 p-3.5 bg-[#F1F3F6] border border-[#CBD2DC] rounded-lg text-sm font-medium text-[#0F131A] max-w-3xl leading-relaxed">
          {getSolverInstructionsText(puzzle.config.readoutOrder)}
        </div>
      )}

      {/* Multi-square part switcher */}
      {puzzle.parts.length > 1 && (
        <div className="flex items-center gap-2 mb-5 flex-wrap">
          {puzzle.parts.map((p, idx) => {
            const solved = partStates[idx]
              ? evaluateGridSums(partStates[idx].grid, p.order, p.magicConstant).allExact
              : false;
            return (
              <button
                key={idx}
                type="button"
                onClick={() => {
                  setPartIdx(idx);
                  setSelectedCell(null);
                  setHintBanner(null);
                  setHighlightedLineCells(new Set());
                }}
                className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-lg border cursor-pointer transition-colors whitespace-nowrap tabular-nums ${
                  safeIdx === idx
                    ? 'bg-[#1E40AF] text-white border-[#1E40AF]'
                    : solved
                      ? 'bg-[#F0FDFA] text-[#0F766E] border-[#99F6E4]'
                      : 'bg-[#FFFFFF] text-[#2F3746] border-[#CBD2DC] hover:border-[#9AA5B4]'
                }`}
              >
                {solved && <Check className="w-3.5 h-3.5" aria-hidden="true" />}
                <span>
                  Part {idx + 1} of {puzzle.parts.length}
                </span>
              </button>
            );
          })}
        </div>
      )}

      {/* Victory Banner */}
      {allPartsSolved && (
        <div className="mb-6 p-6 bg-[#F0FDFA] border border-[#99F6E4] rounded-xl flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="font-display text-2xl font-semibold text-[#0F766E]">
              Cipher solved in {formatTime(elapsedSec)}
            </h2>
            <p className="mt-1 font-mono text-base font-semibold text-[#0F131A] tracking-wide">
              {puzzle.decodedSummary}
            </p>
            <p className="mt-1 text-xs font-medium text-[#0F766E]">
              Every row, column, and diagonal equals {part.magicConstant}
              {hintsUsed > 0 ? ` · ${hintsUsed} ${hintsUsed === 1 ? 'hint' : 'hints'} used` : ' · Solved without hints'}.
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              setPartStates(puzzle.parts.map(makeInitialPartState));
              setTimerStartedAt(Date.now());
              setElapsedSec(0);
              setHintsUsed(0);
              celebratedRef.current = false;
            }}
            className="px-4 py-2 text-sm font-semibold text-white bg-[#0F766E] hover:bg-[#115E59] rounded-lg cursor-pointer transition-colors whitespace-nowrap"
          >
            Solve Again
          </button>
        </div>
      )}

      {/* Interactive Main Layout */}
      <div
        className={
          isSharedSolverMode
            ? 'max-w-[920px] mx-auto space-y-6'
            : 'grid grid-cols-1 lg:grid-cols-12 gap-8 items-start'
        }
      >
        {/* Grid & Controls */}
        <section
          className={`${
            isSharedSolverMode ? '' : 'lg:col-span-7'
          } bg-[#FFFFFF] border border-[#CBD2DC] rounded-xl p-5 sm:p-7`}
        >
          {/* Toolbar */}
          <div className="flex flex-wrap items-center gap-2 pb-5 border-b border-[#CBD2DC]">
            <button
              type="button"
              onClick={handleUndo}
              disabled={state.history.length === 0}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-lg border border-[#CBD2DC] text-[#0F131A] hover:bg-[#F1F3F6] disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer transition-colors whitespace-nowrap"
            >
              <Undo2 className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Undo</span>
            </button>
            <button
              type="button"
              onClick={handleRedo}
              disabled={state.future.length === 0}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-lg border border-[#CBD2DC] text-[#0F131A] hover:bg-[#F1F3F6] disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer transition-colors whitespace-nowrap"
            >
              <Redo2 className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Redo</span>
            </button>
            <button
              type="button"
              onClick={() => setNotesMode((m) => !m)}
              className={`inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-lg border cursor-pointer transition-colors whitespace-nowrap ${
                notesMode
                  ? 'bg-[#EEF2FF] text-[#1E40AF] border-[#C7D2FE]'
                  : 'bg-[#FFFFFF] text-[#0F131A] border-[#CBD2DC] hover:bg-[#F1F3F6]'
              }`}
            >
              <Pencil className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Notes</span>
            </button>
            <button
              type="button"
              onClick={() => {
                if (selectedCell && !part.isGiven[selectedCell[0]][selectedCell[1]]) {
                  setCellValue(selectedCell[0], selectedCell[1], null);
                }
              }}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-lg border border-[#CBD2DC] text-[#0F131A] hover:bg-[#F1F3F6] cursor-pointer transition-colors whitespace-nowrap"
            >
              <Eraser className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Clear</span>
            </button>

            <div className="w-full sm:w-auto sm:ml-auto flex items-center gap-2 pt-1 sm:pt-0">
              {!isSharedSolverMode && (
                <button
                  type="button"
                  onClick={handleHint}
                  disabled={evaluation.allExact}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-lg bg-[#EEF2FF] text-[#1E40AF] hover:bg-[#E0E7FF] disabled:opacity-40 cursor-pointer transition-colors whitespace-nowrap"
                >
                  <Lightbulb className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{hintStep === 1 ? 'Reveal Number' : 'Hint'}</span>
                </button>
              )}
              <button
                type="button"
                onClick={() => setShowValidation((v) => !v)}
                className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-lg border cursor-pointer transition-colors whitespace-nowrap ${
                  showValidation
                    ? 'bg-[#0F131A] text-white border-[#0F131A]'
                    : 'bg-[#FFFFFF] text-[#0F131A] border-[#9AA5B4] hover:bg-[#F1F3F6]'
                }`}
              >
                <Check className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Check</span>
              </button>
              <button
                type="button"
                onClick={handleResetPart}
                aria-label="Reset current square"
                className="inline-flex items-center justify-center p-2 text-xs font-semibold rounded-lg border border-[#CBD2DC] text-[#2F3746] hover:text-[#0F131A] hover:bg-[#F1F3F6] cursor-pointer transition-colors"
              >
                <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            </div>
          </div>

          {hintBanner && (
            <div className="mt-4 px-3.5 py-2.5 bg-[#EEF2FF] border border-[#C7D2FE] rounded-lg text-xs font-semibold text-[#1E40AF]">
              {hintBanner}
            </div>
          )}

          {evaluation.duplicates.size > 0 && (
            <div className="mt-4 px-3.5 py-2.5 bg-[#FEF2F2] border border-[#FECACA] rounded-lg text-xs font-semibold text-[#B91C1C]">
              Duplicate number detected (!). Every number in the magic square should appear exactly once.
            </div>
          )}

          {/* Grid */}
          <div className="py-6 flex justify-center">
            <MagicGrid
              part={part}
              grid={state.grid}
              notes={state.notes}
              interactive={true}
              selectedCell={selectedCell}
              highlightedCells={combinedHighlights}
              revealedCells={revealedSet}
              duplicateCells={evaluation.duplicates}
              showLetterOverlay={prefs.showLetterOverlay}
              showCoords={true}
              showSums={!isSharedSolverMode && prefs.showLiveSums}
              sums={evaluation}
              showValidation={showValidation}
              size="normal"
              onSelectCell={(r, c) => setSelectedCell([r, c])}
              onCellChange={setCellValue}
              onKeyNavigate={handleKeyNavigate}
              onHoverCell={setHoverCell}
            />
          </div>

          {/* Interactive Number Bank (hidden in shared solver mode so numbers used aren't spoiled) */}
          {!isSharedSolverMode && (
            <div className="pt-5 border-t border-[#CBD2DC]">
              <div className="flex flex-wrap items-center justify-between gap-2 mb-2.5">
                <span className="text-xs font-semibold text-[#2F3746]">
                  Number Bank {notesMode ? '(click to toggle pencil note)' : '(click to fill selected cell)'}
                </span>
                <span className="text-xs font-mono font-semibold text-[#434D5E] tabular-nums">
                  Target sum: {part.magicConstant}
                </span>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {part.numberBank.map((num) => {
                  const count = placedCounts.get(num) ?? 0;
                  const isUsed = count > 0;
                  const isDup = count > 1;
                  return (
                    <button
                      key={num}
                      type="button"
                      onClick={() => handleBankClick(num)}
                      className={`min-w-[40px] h-10 px-2.5 rounded-lg border font-mono text-sm font-semibold tabular-nums cursor-pointer transition-colors ${
                        isDup
                          ? 'bg-[#FEF2F2] border-[#DC2626] text-[#B91C1C]'
                          : isUsed
                            ? 'bg-[#F8F9FA] border-[#CBD2DC] text-[#434D5E] line-through opacity-60 hover:opacity-100'
                            : 'bg-[#FFFFFF] border-[#9AA5B4] text-[#0F131A] hover:border-[#1E40AF] hover:text-[#1E40AF] hover:bg-[#EEF2FF]'
                      }`}
                    >
                      {num}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* View Toggles */}
          <div className="mt-5 pt-4 border-t border-[#CBD2DC] flex flex-wrap items-center gap-x-5 gap-y-2 text-xs font-medium text-[#2F3746]">
            <label className="inline-flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={prefs.showLetterOverlay}
                onChange={(e) => onUpdatePrefs({ showLetterOverlay: e.target.checked })}
                className="accent-[#1E40AF]"
              />
              <span>Corner letters</span>
            </label>
            {!isSharedSolverMode && (
              <label className="inline-flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={prefs.showLiveSums}
                  onChange={(e) => onUpdatePrefs({ showLiveSums: e.target.checked })}
                  className="accent-[#1E40AF]"
                />
                <span>Live row/column sums</span>
              </label>
            )}
            <label className="inline-flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={prefs.autoMapLetters}
                onChange={(e) => onUpdatePrefs({ autoMapLetters: e.target.checked })}
                className="accent-[#1E40AF]"
              />
              <span>Auto-fill decoded letters</span>
            </label>

            {!isSharedSolverMode && (
              <button
                type="button"
                onClick={() => setShowAnswerReveal((v) => !v)}
                className="ml-auto text-xs font-semibold text-[#2F3746] underline hover:text-[#0F131A] cursor-pointer"
              >
                {showAnswerReveal ? 'Hide solution' : 'Peek solution'}
              </button>
            )}
          </div>
        </section>

        {/* Right / Below: Scrambled Letters (designer test mode only) & Decoded Message Strip */}
        <section className={isSharedSolverMode ? 'space-y-5' : 'lg:col-span-5 space-y-5'}>
          {!isSharedSolverMode && (
            <div className="bg-[#FFFFFF] border border-[#CBD2DC] rounded-xl p-6">
              <div className="flex items-baseline justify-between gap-4 mb-1">
                <h2 className="font-display text-lg font-semibold text-[#0F131A]">
                  Scrambled Letters
                </h2>
                <span className="text-xs font-mono font-semibold text-[#434D5E] tabular-nums">
                  {part.scrambled.length} cells
                </span>
              </div>
              <p className="text-xs text-[#2F3746] mb-4">
                Listed {getReadoutLabel(puzzle.config.readoutOrder).toLowerCase()}. Hover or click a letter to locate its cell in the grid.
              </p>

              <div className="flex flex-wrap gap-1.5">
                {part.scrambled.map((tok) => {
                  const isGridHover =
                    hoverCell?.[0] === tok.row && hoverCell?.[1] === tok.col;
                  const isSelected =
                    selectedCell?.[0] === tok.row && selectedCell?.[1] === tok.col;
                  const placedNum = state.grid[tok.row][tok.col];
                  return (
                    <button
                      key={tok.readoutIndex}
                      type="button"
                      onMouseEnter={() => setHoverTokenCoord([tok.row, tok.col])}
                      onMouseLeave={() => setHoverTokenCoord(null)}
                      onClick={() => setSelectedCell([tok.row, tok.col])}
                      className={`min-w-[54px] px-2.5 py-2 rounded-lg border font-mono text-xs flex flex-col items-center cursor-pointer transition-colors tabular-nums ${
                        isSelected || isGridHover
                          ? 'bg-[#EEF2FF] border-[#1E40AF] text-[#1E40AF]'
                          : 'bg-[#F8F9FA] border-[#CBD2DC] text-[#0F131A] hover:border-[#9AA5B4]'
                      }`}
                    >
                      <span className="text-[10px] font-medium text-[#434D5E] leading-none mb-1">
                        {tok.coordLabel}
                      </span>
                      <span className="text-sm font-bold leading-none">
                        {tok.char || '·'}
                      </span>
                      <span className="text-[10px] font-medium text-[#2F3746] mt-1 leading-none">
                        {placedNum !== null ? `#${placedNum}` : '#?'}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Decoded Message Strip (always kept!) */}
          <div className="bg-[#FFFFFF] border border-[#CBD2DC] rounded-xl p-6">
            <div className="flex items-baseline justify-between gap-4 mb-1">
              <h2 className="font-display text-lg font-semibold text-[#0F131A]">
                Decoded Message (Write Each Letter Above Its Cell Number)
              </h2>
              <span className="text-xs font-mono font-semibold text-[#434D5E] tabular-nums">
                {decodedSlots.filter((d) => !d.slot.isPadding && d.displayChar).length} /{' '}
                {part.segmentText.length}
              </span>
            </div>
            <p className="text-xs text-[#2F3746] mb-4">
              {prefs.autoMapLetters
                ? 'Letters automatically move here when their square receives a unique number. Click any slot to edit manually.'
                : 'Type each letter into the blank matching its cell number in ascending order.'}
            </p>

            <div className="flex flex-wrap items-end gap-x-1.5 gap-y-3">
              {decodedSlots
                .filter((d) => !d.slot.isPadding)
                .map(({ slot, displayChar, source }) => (
                  <div
                    key={slot.slotIndex}
                    className={`flex flex-col items-center ${
                      puzzle.config.showWordBreaks && slot.spaceBefore ? 'ml-3' : ''
                    }`}
                  >
                    <div className="flex items-end">
                      <input
                        type="text"
                        maxLength={1}
                        aria-label={`Letter for magic number ${slot.magicNumber}`}
                        value={displayChar}
                        onFocus={() => setSelectedCell([slot.row, slot.col])}
                        onChange={(e) => {
                          const ch = e.target.value.slice(-1).toUpperCase();
                          updateCurrentPart((prev) => ({
                            ...prev,
                            manualLetters: {
                              ...prev.manualLetters,
                              [slot.slotIndex]: ch,
                            },
                          }));
                        }}
                        className={`w-8 h-9 border-b-2 rounded-t text-center font-mono text-base font-bold focus:outline-none transition-colors ${
                          displayChar
                            ? source === 'mapped'
                              ? 'border-[#1E40AF] bg-[#EEF2FF] text-[#1E40AF]'
                              : 'border-[#0F766E] bg-[#F0FDFA] text-[#0F766E]'
                            : 'border-[#2F3746] bg-[#F8F9FA] text-[#0F131A] focus:border-[#1E40AF]'
                        }`}
                      />
                      {puzzle.config.showWordBreaks && slot.punctuationAfter && (
                        <span className="ml-0.5 font-mono text-sm font-bold text-[#0F131A] pb-1.5">
                          {slot.punctuationAfter}
                        </span>
                      )}
                    </div>
                    <span className="text-[10px] font-mono font-semibold text-[#2F3746] mt-0.5 tabular-nums">
                      {slot.magicNumber}
                    </span>
                  </div>
                ))}
            </div>

            {showAnswerReveal && !isSharedSolverMode && (
              <div className="mt-5 pt-4 border-t border-[#CBD2DC]">
                <p className="text-xs font-semibold text-[#2F3746] mb-1">Full Solution Message</p>
                <p className="font-mono text-sm font-semibold text-[#0F766E]">
                  {part.segmentDisplay}
                </p>
                {puzzle.parts.length > 1 && (
                  <p className="mt-1 text-xs text-[#434D5E]">
                    Complete message: {puzzle.decodedSummary}
                  </p>
                )}
              </div>
            )}

            {puzzle.parts.length > 1 && totalMissingAcrossPuzzle > 0 && !isSharedSolverMode && (
              <p className="mt-4 pt-3 border-t border-[#CBD2DC] text-xs font-medium text-[#2F3746] tabular-nums">
                {totalMissingAcrossPuzzle} total empty squares remaining across all {puzzle.parts.length} parts.
              </p>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
