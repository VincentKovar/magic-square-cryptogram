import { useState } from 'react';
import {
  Check,
  Copy,
  Download,
  FileCode2,
  FileJson,
  FileText,
  Link2,
  Printer,
} from 'lucide-react';
import { getReadoutLabel } from '../lib/magicSquare';
import { generatePuzzlePdf, getSolverInstructionsText } from '../lib/pdfExport';
import {
  buildPlainTextExport,
  buildStandaloneHtml,
  downloadFile,
  encodePuzzleToUrl,
  serializePuzzleJson,
  slugifyTitle,
} from '../lib/shareExport';
import type { ExportOptions, GeneratedPuzzle } from '../types/puzzle';
import { MagicGrid } from './MagicGrid';

interface ExportViewProps {
  puzzle: GeneratedPuzzle;
  options: ExportOptions;
  onChangeOptions: (patch: Partial<ExportOptions>) => void;
}

export function ExportView({ puzzle, options, onChangeOptions }: ExportViewProps) {
  const [copiedId, setCopiedId] = useState<'link' | 'text' | null>(null);
  const [previewKey, setPreviewKey] = useState<'worksheet' | 'answer'>('worksheet');

  const copyWithFeedback = async (id: 'link' | 'text', text: string) => {
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      const ta = document.createElement('textarea');
      ta.value = text;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
    }
    setCopiedId(id);
    window.setTimeout(() => setCopiedId(null), 2200);
  };

  const handleCopyLink = () => {
    const url = encodePuzzleToUrl(puzzle.config);
    copyWithFeedback('link', url);
  };

  const handleCopyText = () => {
    copyWithFeedback('text', buildPlainTextExport(puzzle, options));
  };

  const handleDownloadPdf = () => {
    generatePuzzlePdf(puzzle, options);
  };

  const handleDownloadHtml = () => {
    const html = buildStandaloneHtml(puzzle, options);
    downloadFile(`${slugifyTitle(puzzle.config.title)}.html`, html, 'text/html;charset=utf-8');
  };

  const handleDownloadJson = () => {
    const json = serializePuzzleJson(puzzle);
    downloadFile(
      `${slugifyTitle(puzzle.config.title)}.json`,
      json,
      'application/json;charset=utf-8'
    );
  };

  const showSidePanel =
    previewKey === 'answer' || options.includeMagicSum || options.includeNumberBank;

  return (
    <div className="max-w-[1280px] mx-auto px-5 sm:px-8 py-8 lg:py-10">
      {/* Header */}
      <div className="no-print mb-8 max-w-2xl">
        <h1 className="font-display text-3xl sm:text-4xl font-semibold tracking-tight text-[#0F131A] leading-tight">
          Export &amp; print worksheet
        </h1>
        <p className="mt-2 text-[15px] text-[#2F3746] leading-relaxed">
          Give solvers a clean printable PDF handout, an offline interactive HTML file, or a shareable link that keeps the magic sum, difficulty, and helper banks hidden.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left: Digital & PDF Controls */}
        <section className="no-print lg:col-span-4 space-y-5">
          {/* Primary PDF & Print actions */}
          <div className="bg-[#FFFFFF] border border-[#CBD2DC] rounded-xl p-6 space-y-3">
            <h2 className="font-display text-lg font-semibold text-[#0F131A] mb-1">
              PDF &amp; Print
            </h2>
            <button
              type="button"
              onClick={handleDownloadPdf}
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-3 text-sm font-semibold text-white bg-[#1E40AF] hover:bg-[#1D4ED8] rounded-lg cursor-pointer transition-colors"
            >
              <Download className="w-4 h-4" aria-hidden="true" />
              <span>Download PDF Worksheet</span>
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold text-[#0F131A] bg-[#FFFFFF] border border-[#9AA5B4] hover:bg-[#F1F3F6] rounded-lg cursor-pointer transition-colors"
            >
              <Printer className="w-4 h-4" aria-hidden="true" />
              <span>Print from Browser</span>
            </button>
          </div>

          {/* Digital Export actions */}
          <div className="bg-[#FFFFFF] border border-[#CBD2DC] rounded-xl p-6 space-y-2.5">
            <h2 className="font-display text-lg font-semibold text-[#0F131A] mb-1">
              Digital Share
            </h2>
            <button
              type="button"
              onClick={handleCopyLink}
              className="w-full inline-flex items-center justify-between gap-2 px-3.5 py-2.5 text-sm font-medium text-[#0F131A] bg-[#F8F9FA] hover:bg-[#F1F3F6] border border-[#CBD2DC] rounded-lg cursor-pointer transition-colors"
            >
              <span className="inline-flex items-center gap-2.5">
                {copiedId === 'link' ? (
                  <Check className="w-4 h-4 text-[#0F766E]" aria-hidden="true" />
                ) : (
                  <Link2 className="w-4 h-4 text-[#1E40AF]" aria-hidden="true" />
                )}
                <span>{copiedId === 'link' ? 'Link Copied' : 'Copy Solver Link'}</span>
              </span>
              <span className="text-xs font-medium text-[#434D5E]">Interactive</span>
            </button>

            <button
              type="button"
              onClick={handleDownloadHtml}
              className="w-full inline-flex items-center justify-between gap-2 px-3.5 py-2.5 text-sm font-medium text-[#0F131A] bg-[#F8F9FA] hover:bg-[#F1F3F6] border border-[#CBD2DC] rounded-lg cursor-pointer transition-colors"
            >
              <span className="inline-flex items-center gap-2.5">
                <FileCode2 className="w-4 h-4 text-[#1E40AF]" aria-hidden="true" />
                <span>Download Standalone HTML</span>
              </span>
              <span className="text-xs font-medium text-[#434D5E]">Offline</span>
            </button>

            <button
              type="button"
              onClick={handleCopyText}
              className="w-full inline-flex items-center justify-between gap-2 px-3.5 py-2.5 text-sm font-medium text-[#0F131A] bg-[#F8F9FA] hover:bg-[#F1F3F6] border border-[#CBD2DC] rounded-lg cursor-pointer transition-colors"
            >
              <span className="inline-flex items-center gap-2.5">
                {copiedId === 'text' ? (
                  <Check className="w-4 h-4 text-[#0F766E]" aria-hidden="true" />
                ) : (
                  <Copy className="w-4 h-4 text-[#2F3746]" aria-hidden="true" />
                )}
                <span>{copiedId === 'text' ? 'Text Copied' : 'Copy Plain Text'}</span>
              </span>
              <span className="text-xs font-medium text-[#434D5E]">Email / Chat</span>
            </button>

            <button
              type="button"
              onClick={handleDownloadJson}
              className="w-full inline-flex items-center justify-between gap-2 px-3.5 py-2.5 text-sm font-medium text-[#0F131A] bg-[#F8F9FA] hover:bg-[#F1F3F6] border border-[#CBD2DC] rounded-lg cursor-pointer transition-colors"
            >
              <span className="inline-flex items-center gap-2.5">
                <FileJson className="w-4 h-4 text-[#2F3746]" aria-hidden="true" />
                <span>Download Editable JSON</span>
              </span>
              <span className="text-xs font-medium text-[#434D5E]">Backup</span>
            </button>
          </div>

          {/* Worksheet Options */}
          <div className="bg-[#FFFFFF] border border-[#CBD2DC] rounded-xl p-6 space-y-3">
            <div className="flex items-center gap-2">
              <FileText className="w-4 h-4 text-[#2F3746]" aria-hidden="true" />
              <h2 className="font-display text-lg font-semibold text-[#0F131A]">
                Worksheet Options
              </h2>
            </div>

            <div>
              <label htmlFor="creator-line" className="block text-xs font-semibold text-[#2F3746] mb-1">
                Header Credit / Event Line
              </label>
              <input
                id="creator-line"
                type="text"
                value={options.creatorLine}
                onChange={(e) => onChangeOptions({ creatorLine: e.target.value })}
                placeholder="e.g. Game Night · Dec 2026"
                className="w-full px-3 py-2 text-xs bg-[#FFFFFF] border border-[#9AA5B4] rounded-lg text-[#0F131A] placeholder:text-[#434D5E]"
              />
            </div>

            <div className="flex items-center justify-between pt-1">
              <span className="text-xs font-semibold text-[#2F3746]">Paper Size</span>
              <div className="flex gap-1 p-0.5 bg-[#F1F3F6] rounded-md">
                {(['letter', 'a4'] as const).map((sz) => (
                  <button
                    key={sz}
                    type="button"
                    onClick={() => onChangeOptions({ pageSize: sz })}
                    className={`px-3 py-1 text-xs font-semibold rounded cursor-pointer uppercase ${
                      options.pageSize === sz
                        ? 'bg-[#FFFFFF] text-[#0F131A] shadow-sm'
                        : 'text-[#2F3746]'
                    }`}
                  >
                    {sz}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-2 pt-2 border-t border-[#CBD2DC] text-xs text-[#0F131A]">
              <label className="flex items-center gap-2.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={options.includeInstructions}
                  onChange={(e) => onChangeOptions({ includeInstructions: e.target.checked })}
                  className="accent-[#1E40AF]"
                />
                <span>Include how-to-solve instructions</span>
              </label>
              <label className="flex items-center gap-2.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={options.includeLetterOverlay}
                  onChange={(e) => onChangeOptions({ includeLetterOverlay: e.target.checked })}
                  className="accent-[#1E40AF]"
                />
                <span>Print scrambled letters in cell corners</span>
              </label>
              <label className="flex items-center gap-2.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={options.includeWordBreaks}
                  onChange={(e) => onChangeOptions({ includeWordBreaks: e.target.checked })}
                  className="accent-[#1E40AF]"
                />
                <span>Preserve word-break gaps &amp; punctuation</span>
              </label>

              <div className="pt-2 mt-2 border-t border-[#E2E6EC] space-y-2">
                <p className="text-[11px] font-semibold text-[#434D5E]">
                  Optional Hints (Off by Default)
                </p>
                <label className="flex items-center gap-2.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={options.includeMagicSum}
                    onChange={(e) => onChangeOptions({ includeMagicSum: e.target.checked })}
                    className="accent-[#1E40AF]"
                  />
                  <span>Show target magic sum</span>
                </label>
                <label className="flex items-center gap-2.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={options.includeDifficultyMeta}
                    onChange={(e) => onChangeOptions({ includeDifficultyMeta: e.target.checked })}
                    className="accent-[#1E40AF]"
                  />
                  <span>Show difficulty &amp; empty cell count</span>
                </label>
                <label className="flex items-center gap-2.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={options.includeNumberBank}
                    onChange={(e) => onChangeOptions({ includeNumberBank: e.target.checked })}
                    className="accent-[#1E40AF]"
                  />
                  <span>Include cross-off number bank</span>
                </label>
                <label className="flex items-center gap-2.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={options.includeScrambledList}
                    onChange={(e) => onChangeOptions({ includeScrambledList: e.target.checked })}
                    className="accent-[#1E40AF]"
                  />
                  <span>Include scrambled letter list below grid</span>
                </label>
              </div>

              <label className="flex items-center gap-2.5 cursor-pointer font-semibold pt-2 border-t border-[#E2E6EC]">
                <input
                  type="checkbox"
                  checked={options.includeAnswerKey}
                  onChange={(e) => onChangeOptions({ includeAnswerKey: e.target.checked })}
                  className="accent-[#0F766E]"
                />
                <span>Append Answer Key on final page</span>
              </label>
            </div>
          </div>
        </section>

        {/* Right: Printable Sheet Preview */}
        <section className="lg:col-span-8 space-y-4">
          <div className="no-print flex items-center justify-between gap-4">
            <span className="text-xs font-semibold text-[#2F3746]">
              Preview · {puzzle.parts.length} worksheet {puzzle.parts.length === 1 ? 'page' : 'pages'}
              {options.includeAnswerKey ? ' + 1 answer key page' : ''}
            </span>
            <div className="flex items-center gap-1 p-1 bg-[#F1F3F6] rounded-lg">
              <button
                type="button"
                onClick={() => setPreviewKey('worksheet')}
                className={`px-3 py-1.5 text-xs font-semibold rounded-md cursor-pointer transition-colors ${
                  previewKey === 'worksheet'
                    ? 'bg-[#FFFFFF] text-[#0F131A] shadow-sm'
                    : 'text-[#2F3746]'
                }`}
              >
                Worksheet
              </button>
              <button
                type="button"
                onClick={() => setPreviewKey('answer')}
                className={`px-3 py-1.5 text-xs font-semibold rounded-md cursor-pointer transition-colors ${
                  previewKey === 'answer'
                    ? 'bg-[#FFFFFF] text-[#0F131A] shadow-sm'
                    : 'text-[#2F3746]'
                }`}
              >
                Answer Key
              </button>
            </div>
          </div>

          <div className="print-sheet bg-[#FFFFFF] border border-[#CBD2DC] rounded-xl p-7 sm:p-10 space-y-10">
            {puzzle.parts.map((part, idx) => (
              <article
                key={idx}
                className={`${idx > 0 ? 'print-page-break pt-10 border-t border-[#CBD2DC]' : ''} print-avoid-break`}
              >
                <div className="flex items-baseline justify-between gap-4 text-xs font-semibold text-[#2F3746] mb-1.5">
                  <span>
                    {previewKey === 'answer' ? 'Answer Key' : 'Solver Worksheet'}
                    {puzzle.parts.length > 1 ? ` · Part ${idx + 1} of ${puzzle.parts.length}` : ''}
                  </span>
                  {options.creatorLine.trim() && <span>{options.creatorLine.trim()}</span>}
                </div>

                <h2 className="font-display text-2xl sm:text-3xl font-semibold text-[#0F131A]">
                  {puzzle.config.title.trim() || 'Magic Square Cipher'}
                </h2>

                <div className="mt-1.5 text-xs font-medium text-[#2F3746] tabular-nums pb-4 border-b border-[#CBD2DC]">
                  {part.order} × {part.order} Grid
                  {(previewKey === 'answer' || options.includeMagicSum) && (
                    <> · Magic Sum: {part.magicConstant}</>
                  )}
                  {(previewKey === 'answer' || options.includeDifficultyMeta) && (
                    <>
                      {' '}
                      · {part.solvability.emptyCount} of {part.solvability.totalCells} empty ·{' '}
                      {part.solvability.deductionTier}
                    </>
                  )}
                </div>

                {idx === 0 && puzzle.config.creatorNote.trim() && (
                  <p className="mt-4 text-sm italic text-[#0F131A] leading-relaxed">
                    {puzzle.config.creatorNote}
                  </p>
                )}

                {idx === 0 && options.includeInstructions && previewKey === 'worksheet' && (
                  <div className="mt-4 p-3.5 rounded-lg bg-[#F1F3F6] border border-[#CBD2DC] text-xs font-medium text-[#0F131A] leading-relaxed">
                    {getSolverInstructionsText(puzzle.config.readoutOrder)}
                  </div>
                )}

                {showSidePanel ? (
                  <div className="mt-6 flex flex-col sm:flex-row items-start gap-8">
                    <MagicGrid
                      part={part}
                      grid={previewKey === 'answer' ? part.solution : part.puzzle}
                      answerKeyMode={previewKey === 'answer'}
                      showLetterOverlay={options.includeLetterOverlay}
                      showCoords={true}
                      showSums={false}
                      size={part.order >= 7 ? 'compact' : 'normal'}
                    />

                    <div className="flex-1 min-w-[180px] space-y-5">
                      {(previewKey === 'answer' || options.includeMagicSum) && (
                        <div>
                          <p className="text-xs font-semibold text-[#2F3746]">Target Magic Sum</p>
                          <p className="font-mono text-4xl font-bold text-[#1E40AF] tabular-nums mt-0.5">
                            {part.magicConstant}
                          </p>
                          <p className="text-xs text-[#434D5E] mt-0.5">
                            Every row, column, and main diagonal
                          </p>
                        </div>
                      )}

                      {options.includeNumberBank && previewKey === 'worksheet' && (
                        <div>
                          <p className="text-xs font-semibold text-[#2F3746] mb-1.5">
                            Numbers Used (Cross Off)
                          </p>
                          <div className="flex flex-wrap gap-1.5 font-mono text-xs text-[#0F131A] tabular-nums">
                            {part.numberBank.map((num) => (
                              <span
                                key={num}
                                className="px-1.5 py-0.5 border border-[#CBD2DC] rounded bg-[#F8F9FA]"
                              >
                                {num}
                              </span>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                ) : (
                  <div className="mt-8 flex justify-center">
                    <MagicGrid
                      part={part}
                      grid={part.puzzle}
                      answerKeyMode={false}
                      showLetterOverlay={options.includeLetterOverlay}
                      showCoords={true}
                      showSums={false}
                      size={part.order >= 7 ? 'compact' : 'normal'}
                    />
                  </div>
                )}

                {options.includeScrambledList && previewKey === 'worksheet' && (
                  <div className="mt-6 pt-4 border-t border-[#CBD2DC]">
                    <p className="text-xs font-semibold text-[#0F131A] mb-2">
                      Scrambled Letters ({getReadoutLabel(puzzle.config.readoutOrder)})
                    </p>
                    <p className="font-mono text-xs text-[#0F131A] leading-relaxed">
                      {part.scrambled
                        .map((t) =>
                          t.isPadding && !t.char
                            ? `${t.coordLabel}:—`
                            : `${t.coordLabel}:${t.char}`
                        )
                        .join('   ')}
                    </p>
                  </div>
                )}

                <div className="mt-8 pt-5 border-t border-[#CBD2DC]">
                  <p className="text-xs font-semibold text-[#0F131A] mb-3">
                    {previewKey === 'answer'
                      ? 'Decoded Message'
                      : 'Decoded Message (Write Each Letter Above Its Cell Number)'}
                  </p>
                  <div className="flex flex-wrap items-end gap-x-1.5 gap-y-3">
                    {part.slots
                      .filter((s) => !s.isPadding)
                      .map((slot) => (
                        <div
                          key={slot.slotIndex}
                          className={`flex flex-col items-center ${
                            options.includeWordBreaks && slot.spaceBefore ? 'ml-3.5' : ''
                          }`}
                        >
                          <div className="flex items-end">
                            <div
                              className={`w-7 h-8 border-b-2 flex items-center justify-center font-mono text-sm font-bold ${
                                previewKey === 'answer'
                                  ? 'border-[#0F766E] text-[#0F766E]'
                                  : 'border-[#2F3746] text-transparent'
                              }`}
                            >
                              {previewKey === 'answer' ? slot.char : '_'}
                            </div>
                            {options.includeWordBreaks && slot.punctuationAfter && (
                              <span className="ml-0.5 font-mono text-sm font-bold text-[#0F131A] pb-1">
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
                </div>
              </article>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
