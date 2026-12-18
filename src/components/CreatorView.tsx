import { useState } from 'react';
import {
  ChevronDown,
  ChevronUp,
  Eye,
  Play,
  Save,
  Shuffle,
  SlidersHorizontal,
} from 'lucide-react';
import {
  DIFFICULTY_PRESETS,
  NUMBER_PRESETS,
  type CharacterMode,
  type DifficultyPreset,
  type GeneratedPuzzle,
  type GivenBias,
  type PaddingMode,
  type PuzzleConfig,
  type ReadoutOrder,
  type SymmetryTransform,
} from '../types/puzzle';
import { computeMagicConstant, getReadoutLabel } from '../lib/magicSquare';
import { MagicGrid } from './MagicGrid';

interface CreatorViewProps {
  config: PuzzleConfig;
  puzzle: GeneratedPuzzle;
  onChangeConfig: (patch: Partial<PuzzleConfig>) => void;
  onSaveToLibrary: () => void;
  onOpenSolver: () => void;
  savedNotice: boolean;
}

export function CreatorView({
  config,
  puzzle,
  onChangeConfig,
  onSaveToLibrary,
  onOpenSolver,
  savedNotice,
}: CreatorViewProps) {
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [previewMode, setPreviewMode] = useState<'puzzle' | 'answer'>('puzzle');
  const [previewPartIdx, setPreviewPartIdx] = useState(0);

  const safePartIdx = Math.min(previewPartIdx, Math.max(0, puzzle.parts.length - 1));
  const activePart = puzzle.parts[safePartIdx];

  const charCount = puzzle.totalEncodedChars;
  const gridCapacity = activePart.order * activePart.order;
  const projectedSum = computeMagicConstant(
    activePart.order,
    config.startValue,
    config.stepValue
  );

  const effectivePercent =
    config.difficulty === 'custom'
      ? Math.round(config.emptyFraction * 100)
      : Math.round(DIFFICULTY_PRESETS[config.difficulty].fraction * 100);

  return (
    <div className="max-w-[1280px] mx-auto px-5 sm:px-8 py-8 lg:py-10">
      {/* Editorial Header */}
      <div className="mb-8 max-w-2xl">
        <h1 className="font-display text-3xl sm:text-4xl font-semibold tracking-tight text-[#0F131A] leading-tight">
          Design a magic square cipher
        </h1>
        <p className="mt-2.5 text-[15px] text-[#2F3746] leading-relaxed">
          Enter a secret message of any length. Squarecipher builds a balanced magic square from your text, removes numbers to set the challenge, and prepares a ready-to-share puzzle.
        </p>
      </div>

      {/* Main 2-column split */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* LEFT: Composer & Settings */}
        <section className="lg:col-span-5 space-y-6">
          {/* Primary Message Card */}
          <div className="bg-[#FFFFFF] border border-[#E2E6EC] rounded-xl p-6 space-y-5">
            <div>
              <label
                htmlFor="puzzle-title"
                className="block text-sm font-semibold text-[#0F131A] mb-1.5"
              >
                Puzzle Title
              </label>
              <input
                id="puzzle-title"
                type="text"
                value={config.title}
                onChange={(e) => onChangeConfig({ title: e.target.value })}
                placeholder="e.g. The Midnight Rendezvous"
                className="w-full px-3.5 py-2.5 text-sm bg-[#FFFFFF] border border-[#C9D1DC] rounded-lg text-[#0F131A] placeholder:text-[#3A4354] focus:border-[#1E40AF] focus:ring-2 focus:ring-[#1E40AF]/15 focus:outline-none"
              />
            </div>

            <div>
              <div className="flex items-baseline justify-between gap-4 mb-1.5">
                <label
                  htmlFor="secret-message"
                  className="text-sm font-semibold text-[#0F131A]"
                >
                  Secret Message
                </label>
                <span className="text-xs font-mono text-[#2F3746] tabular-nums">
                  {charCount} {charCount === 1 ? 'char' : 'chars'}
                  {puzzle.parts.length > 1
                    ? ` · ${puzzle.parts.length} squares`
                    : ` · ${activePart.order}×${activePart.order}`}
                </span>
              </div>
              <textarea
                id="secret-message"
                rows={4}
                value={config.message}
                onChange={(e) => {
                  onChangeConfig({ message: e.target.value });
                  setPreviewPartIdx(0);
                }}
                placeholder="Type a short clue, a password, or a whole paragraph..."
                className="w-full px-3.5 py-2.5 text-sm bg-[#FFFFFF] border border-[#C9D1DC] rounded-lg text-[#0F131A] placeholder:text-[#3A4354] focus:border-[#1E40AF] focus:ring-2 focus:ring-[#1E40AF]/15 focus:outline-none leading-relaxed resize-y"
              />
              <div className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-[#2F3746]">
                <span>Any length supported</span>
                <span aria-hidden="true">·</span>
                <span>
                  {config.allowMultiSquare && puzzle.parts.length > 1
                    ? `Split across ${puzzle.parts.length} solvable ${activePart.order}×${activePart.order} squares`
                    : `${Math.max(0, gridCapacity - activePart.segmentText.length)} unused ${
                        gridCapacity - activePart.segmentText.length === 1 ? 'cell' : 'cells'
                      }`}
                </span>
              </div>
            </div>

            <div>
              <label
                htmlFor="creator-note"
                className="block text-sm font-semibold text-[#0F131A] mb-1.5"
              >
                Solver Clue or Instructions
              </label>
              <textarea
                id="creator-note"
                rows={2}
                value={config.creatorNote}
                onChange={(e) => onChangeConfig({ creatorNote: e.target.value })}
                placeholder="Optional flavor text or instructions shown to the solver"
                className="w-full px-3.5 py-2 text-sm bg-[#FFFFFF] border border-[#C9D1DC] rounded-lg text-[#0F131A] placeholder:text-[#3A4354] focus:border-[#1E40AF] focus:ring-2 focus:ring-[#1E40AF]/15 focus:outline-none"
              />
            </div>

            {/* Difficulty selector */}
            <div className="pt-1 border-t border-[#E2E6EC]">
              <div className="flex items-baseline justify-between mb-2.5 pt-3">
                <span className="text-sm font-semibold text-[#0F131A]">Difficulty</span>
                <span className="text-xs font-mono text-[#2F3746] tabular-nums">
                  {activePart.solvability.emptyCount} of {activePart.solvability.totalCells} empty (
                  {activePart.solvability.emptyPercent}%)
                </span>
              </div>

              <div
                className="grid grid-cols-4 gap-1 p-1 bg-[#F1F3F6] rounded-lg"
                role="tablist"
                aria-label="Difficulty preset"
              >
                {(['easy', 'medium', 'hard', 'custom'] as DifficultyPreset[]).map((level) => {
                  const active = config.difficulty === level;
                  return (
                    <button
                      key={level}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      onClick={() =>
                        onChangeConfig({
                          difficulty: level,
                          emptyFraction:
                            level === 'custom'
                              ? config.emptyFraction
                              : DIFFICULTY_PRESETS[level].fraction,
                        })
                      }
                      className={`py-2 text-xs font-semibold rounded-md transition-colors capitalize cursor-pointer whitespace-nowrap ${
                        active
                          ? 'bg-[#FFFFFF] text-[#0F131A] shadow-sm'
                          : 'text-[#2F3746] hover:text-[#0F131A]'
                      }`}
                    >
                      {level}
                    </button>
                  );
                })}
              </div>

              <p className="mt-2 text-xs text-[#2F3746]">
                {config.difficulty === 'custom'
                  ? `Custom empty density set to ${effectivePercent}% missing numbers.`
                  : DIFFICULTY_PRESETS[config.difficulty].description}
              </p>

              {config.difficulty === 'custom' && (
                <div className="mt-3">
                  <input
                    type="range"
                    aria-label="Missing numbers percentage"
                    min={15}
                    max={75}
                    step={1}
                    value={Math.round(config.emptyFraction * 100)}
                    onChange={(e) =>
                      onChangeConfig({ emptyFraction: Number(e.target.value) / 100 })
                    }
                    className="w-full accent-[#1E40AF] cursor-pointer"
                  />
                  <div className="flex justify-between text-[11px] font-mono text-[#3A4354] mt-0.5 tabular-nums">
                    <span>15% empty</span>
                    <span>48% medium</span>
                    <span>75% empty</span>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Advanced Settings Accordion */}
          <div className="bg-[#FFFFFF] border border-[#E2E6EC] rounded-xl overflow-hidden">
            <button
              type="button"
              onClick={() => setShowAdvanced((prev) => !prev)}
              aria-expanded={showAdvanced}
              className="w-full px-6 py-4 flex items-center justify-between gap-3 text-left hover:bg-[#F8F9FA] transition-colors cursor-pointer"
            >
              <span className="flex items-center gap-2.5 text-sm font-semibold text-[#0F131A]">
                <SlidersHorizontal className="w-4 h-4 text-[#1E40AF]" aria-hidden="true" />
                <span>Advanced Settings</span>
              </span>
              <span className="flex items-center gap-2 text-xs text-[#2F3746]">
                <span className="hidden sm:inline">Grid size &amp; number distribution</span>
                {showAdvanced ? (
                  <ChevronUp className="w-4 h-4" aria-hidden="true" />
                ) : (
                  <ChevronDown className="w-4 h-4" aria-hidden="true" />
                )}
              </span>
            </button>

            {showAdvanced && (
              <div className="px-6 pb-6 pt-2 border-t border-[#E2E6EC] space-y-6">
                {/* Grid Size & Splitting */}
                <div className="space-y-3">
                  <div className="flex items-baseline justify-between">
                    <h3 className="text-sm font-semibold text-[#0F131A]">Grid Size</h3>
                    <span className="text-xs font-mono text-[#2F3746] tabular-nums">
                      Active: {activePart.order} × {activePart.order} ({gridCapacity} cells)
                    </span>
                  </div>

                  <div className="flex flex-wrap gap-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        onChangeConfig({ gridSize: 'auto' });
                        setPreviewPartIdx(0);
                      }}
                      className={`px-3 py-1.5 text-xs font-semibold rounded-lg border cursor-pointer transition-colors whitespace-nowrap ${
                        config.gridSize === 'auto'
                          ? 'bg-[#EEF2FF] text-[#1E40AF] border-[#C7D2FE]'
                          : 'bg-[#FFFFFF] text-[#2F3746] border-[#E2E6EC] hover:border-[#C9D1DC]'
                      }`}
                    >
                      Auto-fit
                    </button>
                    {[3, 4, 5, 6, 7, 8, 9, 10].map((n) => (
                      <button
                        key={n}
                        type="button"
                        onClick={() => {
                          onChangeConfig({ gridSize: n });
                          setPreviewPartIdx(0);
                        }}
                        className={`px-2.5 py-1.5 text-xs font-mono font-semibold rounded-lg border cursor-pointer transition-colors tabular-nums ${
                          config.gridSize === n
                            ? 'bg-[#EEF2FF] text-[#1E40AF] border-[#C7D2FE]'
                            : 'bg-[#FFFFFF] text-[#2F3746] border-[#E2E6EC] hover:border-[#C9D1DC]'
                        }`}
                      >
                        {n}×{n}
                      </button>
                    ))}
                  </div>

                  <label className="flex items-start gap-2.5 text-xs text-[#2F3746] pt-1 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={config.allowMultiSquare}
                      onChange={(e) => {
                        onChangeConfig({ allowMultiSquare: e.target.checked });
                        setPreviewPartIdx(0);
                      }}
                      className="mt-0.5 accent-[#1E40AF]"
                    />
                    <span>
                      Split long messages into multiple sequential squares when text exceeds grid capacity
                    </span>
                  </label>

                  {config.gridSize === 'auto' && config.allowMultiSquare && (
                    <div className="flex items-center justify-between gap-4 pt-1">
                      <label htmlFor="auto-max-order" className="text-xs text-[#2F3746]">
                        Max square size before splitting
                      </label>
                      <select
                        id="auto-max-order"
                        value={config.autoMaxOrder}
                        onChange={(e) => onChangeConfig({ autoMaxOrder: Number(e.target.value) })}
                        className="px-2.5 py-1.5 text-xs font-mono bg-[#FFFFFF] border border-[#C9D1DC] rounded-lg text-[#0F131A]"
                      >
                        {[4, 5, 6, 7, 8, 9, 10].map((o) => (
                          <option key={o} value={o}>
                            {o}×{o} ({o * o} chars)
                          </option>
                        ))}
                      </select>
                    </div>
                  )}
                </div>

                {/* Number Distribution */}
                <div className="pt-5 border-t border-[#E2E6EC] space-y-3">
                  <div className="flex items-baseline justify-between">
                    <h3 className="text-sm font-semibold text-[#0F131A]">Number Distribution</h3>
                    <span className="text-xs font-mono font-semibold text-[#1E40AF] tabular-nums">
                      Magic sum {projectedSum}
                    </span>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label
                        htmlFor="start-value"
                        className="block text-xs font-medium text-[#2F3746] mb-1"
                      >
                        Starting Number
                      </label>
                      <input
                        id="start-value"
                        type="number"
                        value={config.startValue}
                        onChange={(e) => {
                          const val = parseInt(e.target.value, 10);
                          onChangeConfig({ startValue: Number.isFinite(val) ? val : 1 });
                        }}
                        className="w-full px-3 py-2 text-sm font-mono tabular-nums bg-[#FFFFFF] border border-[#C9D1DC] rounded-lg text-[#0F131A]"
                      />
                    </div>
                    <div>
                      <label
                        htmlFor="step-value"
                        className="block text-xs font-medium text-[#2F3746] mb-1"
                      >
                        Step / Interval
                      </label>
                      <input
                        id="step-value"
                        type="number"
                        value={config.stepValue}
                        onChange={(e) => {
                          const val = parseInt(e.target.value, 10);
                          onChangeConfig({
                            stepValue: Number.isFinite(val) && val !== 0 ? val : 1,
                          });
                        }}
                        className="w-full px-3 py-2 text-sm font-mono tabular-nums bg-[#FFFFFF] border border-[#C9D1DC] rounded-lg text-[#0F131A]"
                      />
                    </div>
                  </div>

                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {NUMBER_PRESETS.map((preset) => {
                      const active =
                        config.startValue === preset.startValue &&
                        config.stepValue === preset.stepValue;
                      return (
                        <button
                          key={preset.label}
                          type="button"
                          onClick={() =>
                            onChangeConfig({
                              startValue: preset.startValue,
                              stepValue: preset.stepValue,
                            })
                          }
                          className={`px-2.5 py-1.5 text-xs rounded-lg border cursor-pointer transition-colors whitespace-nowrap ${
                            active
                              ? 'bg-[#EEF2FF] text-[#1E40AF] border-[#C7D2FE] font-semibold'
                              : 'bg-[#FFFFFF] text-[#2F3746] border-[#E2E6EC] hover:border-[#C9D1DC]'
                          }`}
                        >
                          {preset.label}
                        </button>
                      );
                    })}
                  </div>

                  <p className="text-xs font-mono text-[#2F3746] tabular-nums">
                    Range: {activePart.numberBank[0]} to{' '}
                    {activePart.numberBank[activePart.numberBank.length - 1]} (first four:{' '}
                    {activePart.numberBank.slice(0, 4).join(', ')}...)
                  </p>
                </div>

                {/* Clue Distribution & Missing Numbers */}
                <div className="pt-5 border-t border-[#E2E6EC] space-y-3">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label
                        htmlFor="given-bias"
                        className="block text-xs font-medium text-[#2F3746] mb-1"
                      >
                        Clue Placement Bias
                      </label>
                      <select
                        id="given-bias"
                        value={config.givenBias}
                        onChange={(e) => onChangeConfig({ givenBias: e.target.value as GivenBias })}
                        className="w-full px-3 py-2 text-xs bg-[#FFFFFF] border border-[#C9D1DC] rounded-lg text-[#0F131A]"
                      >
                        <option value="balanced">Balanced (recommended)</option>
                        <option value="edges">Favor outer edges</option>
                        <option value="center">Favor center</option>
                        <option value="diagonals">Favor diagonals</option>
                      </select>
                    </div>

                    <div>
                      <label
                        htmlFor="readout-order"
                        className="block text-xs font-medium text-[#2F3746] mb-1"
                      >
                        Scrambled Readout Order
                      </label>
                      <select
                        id="readout-order"
                        value={config.readoutOrder}
                        onChange={(e) =>
                          onChangeConfig({ readoutOrder: e.target.value as ReadoutOrder })
                        }
                        className="w-full px-3 py-2 text-xs bg-[#FFFFFF] border border-[#C9D1DC] rounded-lg text-[#0F131A]"
                      >
                        <option value="row">Row by row</option>
                        <option value="column">Column by column</option>
                        <option value="snake">Snake (alternating)</option>
                        <option value="spiral">Spiral inward</option>
                      </select>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label
                        htmlFor="char-mode"
                        className="block text-xs font-medium text-[#2F3746] mb-1"
                      >
                        Characters Encoded
                      </label>
                      <select
                        id="char-mode"
                        value={config.characterMode}
                        onChange={(e) =>
                          onChangeConfig({ characterMode: e.target.value as CharacterMode })
                        }
                        className="w-full px-3 py-2 text-xs bg-[#FFFFFF] border border-[#C9D1DC] rounded-lg text-[#0F131A]"
                      >
                        <option value="letters">Letters only (A–Z)</option>
                        <option value="alphanumeric">Letters &amp; digits</option>
                        <option value="all_visible">All visible symbols</option>
                      </select>
                    </div>

                    <div>
                      <label
                        htmlFor="padding-mode"
                        className="block text-xs font-medium text-[#2F3746] mb-1"
                      >
                        Unused Cell Padding
                      </label>
                      <select
                        id="padding-mode"
                        value={config.paddingMode}
                        onChange={(e) =>
                          onChangeConfig({ paddingMode: e.target.value as PaddingMode })
                        }
                        className="w-full px-3 py-2 text-xs bg-[#FFFFFF] border border-[#C9D1DC] rounded-lg text-[#0F131A]"
                      >
                        <option value="blank">Leave blank (marked ·)</option>
                        <option value="filler_x">Pad with X</option>
                        <option value="filler_random">Random null letters</option>
                      </select>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 items-end">
                    <div>
                      <label
                        htmlFor="symmetry-mode"
                        className="block text-xs font-medium text-[#2F3746] mb-1"
                      >
                        Square Symmetry
                      </label>
                      <select
                        id="symmetry-mode"
                        value={config.symmetry}
                        onChange={(e) =>
                          onChangeConfig({
                            symmetry: e.target.value as 'auto' | SymmetryTransform,
                          })
                        }
                        className="w-full px-3 py-2 text-xs bg-[#FFFFFF] border border-[#C9D1DC] rounded-lg text-[#0F131A]"
                      >
                        <option value="auto">Auto from message</option>
                        <option value="r0">Standard (0°)</option>
                        <option value="r90">Rotated 90°</option>
                        <option value="r180">Rotated 180°</option>
                        <option value="r270">Rotated 270°</option>
                        <option value="flip_h">Mirrored horizontal</option>
                        <option value="flip_v">Mirrored vertical</option>
                        <option value="flip_diag">Main diagonal flip</option>
                        <option value="flip_anti">Anti-diagonal flip</option>
                      </select>
                    </div>

                    <button
                      type="button"
                      onClick={() => onChangeConfig({ seedOffset: config.seedOffset + 1 })}
                      className="inline-flex items-center justify-center gap-2 px-3 py-2 text-xs font-semibold text-[#0F131A] bg-[#F1F3F6] hover:bg-[#E2E6EC] rounded-lg transition-colors cursor-pointer whitespace-nowrap"
                    >
                      <Shuffle className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Shuffle Pattern</span>
                    </button>
                  </div>

                  <label className="flex items-center gap-2.5 text-xs text-[#2F3746] pt-1 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={config.showWordBreaks}
                      onChange={(e) => onChangeConfig({ showWordBreaks: e.target.checked })}
                      className="accent-[#1E40AF]"
                    />
                    <span>Show word-break spacing &amp; punctuation hints in decoded strip</span>
                  </label>
                </div>
              </div>
            )}
          </div>
        </section>

        {/* RIGHT: Live Preview Workbench */}
        <section className="lg:col-span-7 space-y-5">
          <div className="bg-[#FFFFFF] border border-[#E2E6EC] rounded-xl p-6 sm:p-8">
            {/* Preview Top Row */}
            <div className="flex flex-wrap items-center justify-between gap-4 pb-5 border-b border-[#E2E6EC]">
              <div>
                <h2 className="font-display text-xl font-semibold text-[#0F131A]">
                  {config.title.trim() || 'Untitled Puzzle'}
                </h2>
                <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-[#2F3746] tabular-nums">
                  <span>
                    {activePart.order} × {activePart.order} grid
                  </span>
                  <span aria-hidden="true">·</span>
                  <span className="font-medium text-[#0F131A]">
                    Magic sum {activePart.magicConstant}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>
                    {activePart.solvability.emptyCount} empty ({activePart.solvability.emptyPercent}%)
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>
                    {activePart.solvability.fullyLinearSolvable
                      ? 'Direct sum deduction'
                      : `${activePart.solvability.deductionTier} logic`}
                  </span>
                </div>
              </div>

              <div className="flex items-center gap-1 p-1 bg-[#F1F3F6] rounded-lg">
                <button
                  type="button"
                  onClick={() => setPreviewMode('puzzle')}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                    previewMode === 'puzzle'
                      ? 'bg-[#FFFFFF] text-[#0F131A] shadow-sm'
                      : 'text-[#2F3746] hover:text-[#0F131A]'
                  }`}
                >
                  <span>Solver View</span>
                </button>
                <button
                  type="button"
                  onClick={() => setPreviewMode('answer')}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                    previewMode === 'answer'
                      ? 'bg-[#FFFFFF] text-[#0F131A] shadow-sm'
                      : 'text-[#2F3746] hover:text-[#0F131A]'
                  }`}
                >
                  <Eye className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Answer Key</span>
                </button>
              </div>
            </div>

            {/* Multi-square part switcher */}
            {puzzle.parts.length > 1 && (
              <div className="flex items-center gap-2 pt-4 flex-wrap">
                <span className="text-xs font-medium text-[#2F3746] mr-1">Squares:</span>
                {puzzle.parts.map((part, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => setPreviewPartIdx(idx)}
                    className={`px-3 py-1.5 text-xs font-semibold rounded-lg border cursor-pointer transition-colors whitespace-nowrap tabular-nums ${
                      safePartIdx === idx
                        ? 'bg-[#EEF2FF] text-[#1E40AF] border-[#C7D2FE]'
                        : 'bg-[#FFFFFF] text-[#2F3746] border-[#E2E6EC] hover:border-[#C9D1DC]'
                    }`}
                  >
                    Part {idx + 1} of {puzzle.parts.length}
                  </button>
                ))}
              </div>
            )}

            {/* Magic Square Display */}
            <div className="py-6 flex justify-center">
              <MagicGrid
                part={activePart}
                grid={previewMode === 'answer' ? activePart.solution : activePart.puzzle}
                answerKeyMode={previewMode === 'answer'}
                showLetterOverlay={true}
                showCoords={true}
                showSums={false}
                size={activePart.order >= 7 ? 'compact' : 'normal'}
              />
            </div>

            {/* Scrambled Letters Preview */}
            <div className="pt-5 border-t border-[#E2E6EC]">
              <div className="flex items-baseline justify-between gap-4 mb-2.5">
                <h3 className="text-xs font-semibold text-[#2F3746]">
                  Scrambled Letters ({getReadoutLabel(config.readoutOrder)})
                </h3>
                <span className="text-xs font-mono text-[#3A4354] tabular-nums">
                  {activePart.scrambled.length} cells
                </span>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {activePart.scrambled.map((tok) => (
                  <span
                    key={tok.readoutIndex}
                    className={`inline-flex items-baseline gap-1 px-2 py-1 rounded border font-mono text-xs tabular-nums ${
                      tok.isPadding && !tok.char
                        ? 'bg-[#F8F9FA] border-[#E2E6EC] text-[#3A4354]'
                        : 'bg-[#F8F9FA] border-[#E2E6EC] text-[#0F131A]'
                    }`}
                  >
                    <span className="text-[10px] text-[#3A4354]">{tok.coordLabel}</span>
                    <span className="font-semibold">{tok.char || '·'}</span>
                  </span>
                ))}
              </div>
            </div>

            {/* Decoded Message Strip Preview */}
            <div className="mt-5 pt-5 border-t border-[#E2E6EC]">
              <div className="flex items-baseline justify-between gap-4 mb-2">
                <h3 className="text-xs font-semibold text-[#2F3746]">
                  {previewMode === 'answer'
                    ? 'Decoded Message (Ordered by Magic Number)'
                    : 'Decoded Answer Blanks (Shown to Solver)'}
                </h3>
              </div>
              <div className="flex flex-wrap items-end gap-x-1.5 gap-y-2.5">
                {activePart.slots
                  .filter((s) => !s.isPadding)
                  .map((slot) => (
                    <div
                      key={slot.slotIndex}
                      className={`flex flex-col items-center ${
                        config.showWordBreaks && slot.spaceBefore ? 'ml-3' : ''
                      }`}
                    >
                      <div className="flex items-end">
                        <div
                          className={`w-7 h-8 border-b-2 flex items-center justify-center font-mono text-sm font-semibold rounded-t ${
                            previewMode === 'answer'
                              ? 'border-[#0F766E] bg-[#F0FDFA] text-[#0F766E]'
                              : 'border-[#C9D1DC] bg-[#F8F9FA] text-transparent'
                          }`}
                        >
                          {previewMode === 'answer' ? slot.char : '_'}
                        </div>
                        {config.showWordBreaks && slot.punctuationAfter && (
                          <span className="ml-0.5 font-mono text-sm font-bold text-[#0F131A] pb-1">
                            {slot.punctuationAfter}
                          </span>
                        )}
                      </div>
                      <span className="text-[10px] font-mono text-[#3A4354] mt-0.5 tabular-nums">
                        {slot.magicNumber}
                      </span>
                    </div>
                  ))}
              </div>
            </div>

            {/* Action Footer */}
            <div className="mt-6 pt-5 border-t border-[#E2E6EC] flex flex-wrap items-center justify-between gap-3">
              <button
                type="button"
                onClick={onSaveToLibrary}
                className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold text-[#0F131A] bg-[#FFFFFF] border border-[#C9D1DC] hover:bg-[#F1F3F6] rounded-lg transition-colors cursor-pointer whitespace-nowrap"
              >
                <Save className="w-4 h-4" aria-hidden="true" />
                <span>{savedNotice ? 'Saved to Library' : 'Save Draft'}</span>
              </button>

              <button
                type="button"
                onClick={onOpenSolver}
                className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-[#1E40AF] hover:bg-[#1D4ED8] rounded-lg transition-colors cursor-pointer whitespace-nowrap"
              >
                <Play className="w-4 h-4" aria-hidden="true" />
                <span>Test &amp; Solve Puzzle</span>
              </button>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
