import React from 'react';
import { colToLabel } from '../lib/magicSquare';
import type { LineCheckResult } from '../lib/puzzleEngine';
import type { MagicSquarePart } from '../types/puzzle';

interface MagicGridProps {
  part: MagicSquarePart;
  /** Grid values to render */
  grid: (number | null)[][];
  /** Optional pencil notes [r][c] */
  notes?: number[][][];
  /** Interactive editing mode */
  interactive?: boolean;
  /** Currently selected cell */
  selectedCell?: [number, number] | null;
  /** Highlighted cells (e.g., from scrambled letter hover or hint line) */
  highlightedCells?: Set<string>;
  /** Cells revealed via hint */
  revealedCells?: Set<string>;
  /** Cells with duplicate values */
  duplicateCells?: Set<string>;
  /** Show subtle answer styling (used when previewing solution / answer key) */
  answerKeyMode?: boolean;
  /** Show scrambled letter in top-left corner of each cell */
  showLetterOverlay?: boolean;
  /** Show coordinate labels (A, B, C / 1, 2, 3) */
  showCoords?: boolean;
  /** Show live row, column, and diagonal sums */
  showSums?: boolean;
  /** Precomputed line evaluation sums */
  sums?: {
    rows: LineCheckResult[];
    cols: LineCheckResult[];
    diagMain: LineCheckResult;
    diagAnti: LineCheckResult;
  };
  /** Highlight wrong user entries when user clicks Check */
  showValidation?: boolean;
  /** Visual density */
  size?: 'compact' | 'normal';
  /** Handlers */
  onSelectCell?: (r: number, c: number) => void;
  onCellChange?: (r: number, c: number, value: number | null) => void;
  onKeyNavigate?: (r: number, c: number, key: string) => void;
  onHoverCell?: (cell: [number, number] | null) => void;
}

function sumBadgeClass(status: LineCheckResult['status']): string {
  switch (status) {
    case 'exact':
      return 'bg-[#F0FDFA] text-[#0F766E] border-[#99F6E4]';
    case 'low':
    case 'high':
      return 'bg-[#FFFBEB] text-[#B45309] border-[#FDE68A]';
    default:
      return 'bg-[#F1F3F6] text-[#2F3746] border-transparent';
  }
}

function sumLabel(res: LineCheckResult, target: number): string {
  if (res.status === 'empty') return '·';
  if (res.status === 'exact') return `${res.sum} ✓`;
  if (res.status === 'low') return `${res.sum} ↓`;
  if (res.status === 'high') return `${res.sum} ↑`;
  const rem = target - res.sum;
  return rem >= 0 ? `${res.sum}` : `${res.sum}!`;
}

export function MagicGrid({
  part,
  grid,
  notes,
  interactive = false,
  selectedCell = null,
  highlightedCells,
  revealedCells,
  duplicateCells,
  answerKeyMode = false,
  showLetterOverlay = true,
  showCoords = true,
  showSums = false,
  sums,
  showValidation = false,
  size = 'normal',
  onSelectCell,
  onCellChange,
  onKeyNavigate,
  onHoverCell,
}: MagicGridProps) {
  const n = part.order;
  const maxNumDigits = Math.max(...part.numberBank.map((v) => String(Math.abs(v)).length + (v < 0 ? 1 : 0)));

  // Calculate crisp readable cell sizing that scales cleanly from 3x3 to 10x10
  let cellSizePx = 62;
  if (size === 'compact') {
    cellSizePx = n <= 4 ? 54 : n <= 6 ? 46 : n <= 8 ? 38 : 34;
  } else {
    cellSizePx = n <= 3 ? 82 : n <= 4 ? 72 : n <= 5 ? 64 : n <= 6 ? 56 : n <= 8 ? 48 : 42;
  }

  const fontSizeClass =
    cellSizePx >= 64
      ? maxNumDigits >= 4
        ? 'text-base'
        : 'text-2xl'
      : cellSizePx >= 50
        ? maxNumDigits >= 4
          ? 'text-sm'
          : 'text-lg'
        : maxNumDigits >= 3
          ? 'text-xs'
          : 'text-sm';

  const cornerSizeClass = cellSizePx >= 56 ? 'text-[11px]' : 'text-[9px]';

  const gridTemplateCols = showSums
    ? `repeat(${n}, minmax(${cellSizePx}px, ${cellSizePx}px)) 56px`
    : `repeat(${n}, minmax(${cellSizePx}px, ${cellSizePx}px))`;

  return (
    <div className="overflow-x-auto pb-2">
      <div className="inline-flex flex-col items-start">
        {/* Column coordinate headers */}
        {showCoords && (
          <div
            className="grid gap-1.5 mb-1.5"
            style={{
              gridTemplateColumns: gridTemplateCols,
              marginLeft: showCoords ? '24px' : undefined,
            }}
          >
            {Array.from({ length: n }, (_, c) => (
              <div
                key={c}
                className="text-center font-mono text-[11px] font-medium text-[#3A4354] tabular-nums select-none"
              >
                {colToLabel(c)}
              </div>
            ))}
            {showSums && (
              <div className="text-center font-mono text-[10px] font-medium text-[#3A4354] self-end pb-0.5 select-none">
                Sum
              </div>
            )}
          </div>
        )}

        {/* Rows */}
        <div className="flex flex-col gap-1.5">
          {Array.from({ length: n }, (_, r) => (
            <div key={r} className="flex items-center gap-0">
              {showCoords && (
                <div className="w-6 pr-1.5 text-right font-mono text-[11px] font-medium text-[#3A4354] tabular-nums select-none">
                  {r + 1}
                </div>
              )}

              <div className="grid gap-1.5 items-center" style={{ gridTemplateColumns: gridTemplateCols }}>
                {Array.from({ length: n }, (_, c) => {
                  const key = `${r},${c}`;
                  const val = grid[r]?.[c] ?? null;
                  const isGiven = part.isGiven[r][c];
                  const isSelected = selectedCell?.[0] === r && selectedCell?.[1] === c;
                  const isHighlighted = highlightedCells?.has(key) ?? false;
                  const isRevealed = revealedCells?.has(key) ?? false;
                  const isDup = duplicateCells?.has(key) ?? false;
                  const isWrong =
                    showValidation &&
                    !isGiven &&
                    val !== null &&
                    val !== part.solution[r][c];
                  const isCorrectEntry =
                    showValidation &&
                    !isGiven &&
                    val !== null &&
                    val === part.solution[r][c];
                  const letter = part.letters[r][c];
                  const isPad = part.isPadding[r][c];
                  const cellNotes = notes?.[r]?.[c] ?? [];

                  let surfaceClasses = 'bg-[#FFFFFF] border-[#C9D1DC] text-[#0F131A]';
                  if (answerKeyMode && !isGiven) {
                    surfaceClasses = 'bg-[#EEF2FF] border-[#A5B4FC] text-[#1E40AF]';
                  } else if (isGiven) {
                    surfaceClasses = 'bg-[#F1F3F6] border-[#C9D1DC] text-[#0F131A]';
                  }
                  if (isDup || isWrong) {
                    surfaceClasses = 'bg-[#FEF2F2] border-[#DC2626] text-[#B91C1C]';
                  } else if (isCorrectEntry) {
                    surfaceClasses = 'bg-[#F0FDFA] border-[#0F766E] text-[#0F766E]';
                  } else if (isRevealed) {
                    surfaceClasses = 'bg-[#EEF2FF] border-[#818CF8] text-[#1E40AF]';
                  }
                  if (isHighlighted && !isSelected) {
                    surfaceClasses += ' ring-2 ring-[#C7D2FE] bg-[#F5F7FF]';
                  }
                  if (isSelected) {
                    surfaceClasses += ' border-[#1E40AF] ring-2 ring-[#1E40AF]/25 z-10';
                  }

                  return (
                    <div
                      key={c}
                      role={interactive ? 'button' : undefined}
                      tabIndex={interactive ? (isSelected ? 0 : -1) : undefined}
                      aria-label={`Cell ${colToLabel(c)}${r + 1}${letter ? `, letter ${letter}` : ''}${
                        val !== null ? `, value ${val}` : ', empty'
                      }${isGiven ? ', fixed clue' : ''}`}
                      onMouseEnter={() => onHoverCell?.([r, c])}
                      onMouseLeave={() => onHoverCell?.(null)}
                      onClick={() => interactive && onSelectCell?.(r, c)}
                      onKeyDown={(e) => {
                        if (!interactive) return;
                        if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Tab'].includes(e.key)) {
                          e.preventDefault();
                          onKeyNavigate?.(r, c, e.key);
                        } else if ((e.key === 'Backspace' || e.key === 'Delete') && !isGiven) {
                          e.preventDefault();
                          onCellChange?.(r, c, null);
                        }
                      }}
                      style={{ width: `${cellSizePx}px`, height: `${cellSizePx}px` }}
                      className={`relative rounded-lg border transition-colors flex items-center justify-center select-none ${surfaceClasses} ${
                        interactive ? 'cursor-pointer focus:outline-none' : ''
                      }`}
                    >
                      {/* Corner scrambled letter */}
                      {showLetterOverlay && (
                        <span
                          className={`absolute top-1 left-1.5 font-mono font-semibold leading-none pointer-events-none ${cornerSizeClass} ${
                            isPad && !letter
                              ? 'text-[#5E687A]'
                              : isPad
                                ? 'text-[#3A4354]'
                                : 'text-[#1E40AF]'
                          }`}
                        >
                          {letter || (isPad ? '·' : '')}
                        </span>
                      )}

                      {/* Status symbol for dup/wrong (never color-only!) */}
                      {(isDup || isWrong) && (
                        <span
                          aria-hidden="true"
                          className="absolute top-0.5 right-1.5 text-[10px] font-bold text-[#B91C1C]"
                        >
                          !
                        </span>
                      )}

                      {/* Pencil notes when cell is empty */}
                      {val === null && cellNotes.length > 0 && (
                        <div className="px-1 pt-2.5 flex flex-wrap justify-center gap-x-1 gap-y-0 text-[9px] font-mono text-[#2F3746] leading-tight">
                          {cellNotes.slice(0, 6).map((note) => (
                            <span key={note}>{note}</span>
                          ))}
                        </div>
                      )}

                      {/* Value display or inline numeric input */}
                      {interactive && !isGiven && isSelected ? (
                        <input
                          type="text"
                          inputMode="numeric"
                          autoFocus
                          aria-label={`Enter value for ${colToLabel(c)}${r + 1}`}
                          value={val !== null ? String(val) : ''}
                          onChange={(e) => {
                            const raw = e.target.value.replace(/[^0-9-]/g, '');
                            if (raw === '' || raw === '-') {
                              onCellChange?.(r, c, null);
                            } else {
                              const parsed = parseInt(raw, 10);
                              if (Number.isFinite(parsed)) {
                                onCellChange?.(r, c, parsed);
                              }
                            }
                          }}
                          onKeyDown={(e) => {
                            if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.key)) {
                              e.preventDefault();
                              onKeyNavigate?.(r, c, e.key);
                            } else if (e.key === 'Enter') {
                              e.preventDefault();
                              onKeyNavigate?.(r, c, 'ArrowRight');
                            }
                          }}
                          className={`w-full h-full bg-transparent text-center font-mono font-semibold tabular-nums focus:outline-none ${fontSizeClass} ${
                            showLetterOverlay ? 'pt-2.5' : ''
                          }`}
                        />
                      ) : (
                        <span
                          className={`font-mono tabular-nums ${
                            isGiven || answerKeyMode ? 'font-bold' : 'font-semibold'
                          } ${fontSizeClass} ${showLetterOverlay && val !== null ? 'pt-2' : ''}`}
                        >
                          {val !== null ? val : ''}
                        </span>
                      )}
                    </div>
                  );
                })}

                {/* Row Sum indicator */}
                {showSums && sums && (
                  <div
                    className={`h-8 flex items-center justify-center rounded-md border font-mono text-xs font-semibold tabular-nums px-1 ${sumBadgeClass(
                      sums.rows[r].status
                    )}`}
                    title={`Row ${r + 1} sum: ${sums.rows[r].sum} (target ${part.magicConstant})`}
                  >
                    {sumLabel(sums.rows[r], part.magicConstant)}
                  </div>
                )}
              </div>
            </div>
          ))}

          {/* Column Sum row + Diagonal indicator */}
          {showSums && sums && (
            <div className="flex items-center mt-0.5">
              {showCoords && <div className="w-6 pr-1.5 text-right font-mono text-[10px] text-[#3A4354]">Σ</div>}
              <div className="grid gap-1.5 items-center" style={{ gridTemplateColumns: gridTemplateCols }}>
                {sums.cols.map((colRes, c) => (
                  <div
                    key={c}
                    className={`h-8 flex items-center justify-center rounded-md border font-mono text-xs font-semibold tabular-nums px-1 ${sumBadgeClass(
                      colRes.status
                    )}`}
                    title={`Column ${colToLabel(c)} sum: ${colRes.sum} (target ${part.magicConstant})`}
                  >
                    {sumLabel(colRes, part.magicConstant)}
                  </div>
                ))}
                <div
                  className={`flex flex-col items-center justify-center rounded-md border font-mono text-[10px] font-semibold tabular-nums py-1 leading-tight ${
                    sums.diagMain.status === 'exact' && sums.diagAnti.status === 'exact'
                      ? 'bg-[#F0FDFA] text-[#0F766E] border-[#99F6E4]'
                      : sums.diagMain.status === 'low' ||
                          sums.diagMain.status === 'high' ||
                          sums.diagAnti.status === 'low' ||
                          sums.diagAnti.status === 'high'
                        ? 'bg-[#FFFBEB] text-[#B45309] border-[#FDE68A]'
                        : 'bg-[#F1F3F6] text-[#5A6475] border-transparent'
                  }`}
                  title={`Main diagonal (↘): ${sums.diagMain.sum}, Anti-diagonal (↙): ${sums.diagAnti.sum}`}
                >
                  <span>↘{sums.diagMain.sum || '·'}</span>
                  <span>↙{sums.diagAnti.sum || '·'}</span>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
