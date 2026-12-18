import { useRef, useState } from 'react';
import { Copy, Play, Trash2, Upload, Edit3 } from 'lucide-react';
import { generatePuzzle } from '../lib/puzzleEngine';
import { parseImportedJson } from '../lib/shareExport';
import type { PuzzleConfig, SavedPuzzle } from '../types/puzzle';

interface LibraryViewProps {
  items: SavedPuzzle[];
  onOpenInCreator: (config: PuzzleConfig, id: string) => void;
  onOpenInSolver: (config: PuzzleConfig, id: string) => void;
  onDuplicate: (item: SavedPuzzle) => void;
  onDelete: (id: string) => void;
  onImport: (config: PuzzleConfig) => void;
}

export function LibraryView({
  items,
  onOpenInCreator,
  onOpenInSolver,
  onDuplicate,
  onDelete,
  onImport,
}: LibraryViewProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [importError, setImportError] = useState<string | null>(null);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const content = typeof reader.result === 'string' ? reader.result : '';
      const cfg = parseImportedJson(content);
      if (!cfg) {
        setImportError('That file does not look like a valid Squarecipher JSON puzzle.');
      } else {
        setImportError(null);
        onImport(cfg);
      }
      e.target.value = '';
    };
    reader.readAsText(file);
  };

  return (
    <div className="max-w-[1280px] mx-auto px-5 sm:px-8 py-8 lg:py-10">
      <div className="flex flex-wrap items-end justify-between gap-4 mb-8">
        <div className="max-w-2xl">
          <h1 className="font-display text-3xl sm:text-4xl font-semibold tracking-tight text-[#0F131A] leading-tight">
            Saved puzzles
          </h1>
          <p className="mt-2 text-[15px] text-[#2F3746]">
            Reopen drafts, explore starter examples, or import a puzzle JSON backup.
          </p>
        </div>

        <div>
          <input
            ref={fileInputRef}
            type="file"
            accept=".json,application/json"
            onChange={handleFileChange}
            className="hidden"
          />
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold text-[#0F131A] bg-[#FFFFFF] border border-[#C9D1DC] hover:bg-[#F1F3F6] rounded-lg cursor-pointer transition-colors whitespace-nowrap"
          >
            <Upload className="w-4 h-4" aria-hidden="true" />
            <span>Import JSON</span>
          </button>
        </div>
      </div>

      {importError && (
        <div className="mb-6 px-4 py-3 bg-[#FEF2F2] border border-[#FECACA] rounded-lg text-sm text-[#B91C1C]">
          {importError}
        </div>
      )}

      {items.length === 0 ? (
        <div className="bg-[#FFFFFF] border border-[#E2E6EC] rounded-xl p-10 text-center">
          <h2 className="font-display text-xl font-semibold text-[#0F131A]">
            No saved puzzles yet
          </h2>
          <p className="mt-2 text-sm text-[#2F3746]">
            Create a puzzle and click Save Draft to keep it in your browser library.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {items.map((item) => {
            const preview = generatePuzzle(item.config);
            const firstPart = preview.parts[0];
            const dateStr = new Date(item.updatedAt).toLocaleDateString(undefined, {
              month: 'short',
              day: 'numeric',
              year: 'numeric',
            });

            return (
              <article
                key={item.id}
                className="bg-[#FFFFFF] border border-[#E2E6EC] rounded-xl p-6 flex flex-col justify-between gap-5"
              >
                <div>
                  <div className="text-xs text-[#3A4354] tabular-nums mb-1.5">
                    {firstPart.order} × {firstPart.order}
                    {preview.parts.length > 1 ? ` · ${preview.parts.length} parts` : ''}
                    {' · '}
                    <span className="capitalize">{item.config.difficulty}</span>
                    {' · '}
                    {dateStr}
                  </div>
                  <h2 className="font-display text-xl font-semibold text-[#0F131A] leading-snug">
                    {item.title}
                  </h2>
                  <p className="mt-2 font-mono text-xs text-[#2F3746] line-clamp-2">
                    {item.config.message}
                  </p>
                  <div className="mt-3 text-xs text-[#2F3746] tabular-nums">
                    Magic sum {firstPart.magicConstant} · {firstPart.solvability.emptyCount} empty ·{' '}
                    {preview.totalEncodedChars} chars
                  </div>
                </div>

                <div className="pt-4 border-t border-[#E2E6EC] flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => onOpenInSolver(item.config, item.id)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-[#1E40AF] hover:bg-[#1D4ED8] rounded-md cursor-pointer transition-colors whitespace-nowrap"
                    >
                      <Play className="w-3 h-3" aria-hidden="true" />
                      <span>Solve</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onOpenInCreator(item.config, item.id)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-[#0F131A] bg-[#F1F3F6] hover:bg-[#E2E6EC] rounded-md cursor-pointer transition-colors whitespace-nowrap"
                    >
                      <Edit3 className="w-3 h-3" aria-hidden="true" />
                      <span>Edit</span>
                    </button>
                  </div>

                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => onDuplicate(item)}
                      aria-label={`Duplicate ${item.title}`}
                      className="p-1.5 text-[#2F3746] hover:text-[#0F131A] hover:bg-[#F1F3F6] rounded cursor-pointer transition-colors"
                    >
                      <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onDelete(item.id)}
                      aria-label={`Delete ${item.title}`}
                      className="p-1.5 text-[#5A6475] hover:text-[#B91C1C] hover:bg-[#FEF2F2] rounded cursor-pointer transition-colors"
                    >
                      <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
