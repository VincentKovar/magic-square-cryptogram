import { useEffect, useMemo, useState } from 'react';
import { CreatorView } from './components/CreatorView';
import { ExportView } from './components/ExportView';
import { LibraryView } from './components/LibraryView';
import { SolverView } from './components/SolverView';
import { TopBar, type AppRoute } from './components/TopBar';
import { generatePuzzlePdf } from './lib/pdfExport';
import { generatePuzzle } from './lib/puzzleEngine';
import { clearPuzzleHash, decodePuzzleFromHash } from './lib/shareExport';
import {
  deleteSavedPuzzle,
  loadLibrary,
  loadPrefs,
  savePrefs,
  upsertSavedPuzzle,
  type UserPrefs,
} from './lib/storage';
import {
  DEFAULT_CONFIG,
  type ExportOptions,
  type PuzzleConfig,
  type SavedPuzzle,
} from './types/puzzle';

const DEFAULT_EXPORT_OPTIONS: ExportOptions = {
  includeInstructions: true,
  includeMagicSum: false,
  includeDifficultyMeta: false,
  includeNumberBank: false,
  includeScrambledList: false,
  includeLetterOverlay: true,
  includeWordBreaks: true,
  includeAnswerKey: true,
  pageSize: 'letter',
  creatorLine: '',
};

export default function App() {
  const [route, setRoute] = useState<AppRoute>('create');
  const [config, setConfig] = useState<PuzzleConfig>(DEFAULT_CONFIG);
  const [activeSavedId, setActiveSavedId] = useState<string | undefined>(undefined);
  const [isSharedSolverMode, setIsSharedSolverMode] = useState(false);
  const [library, setLibrary] = useState<SavedPuzzle[]>(() => loadLibrary());
  const [prefs, setPrefs] = useState<UserPrefs>(() => loadPrefs());
  const [exportOptions, setExportOptions] = useState<ExportOptions>(DEFAULT_EXPORT_OPTIONS);
  const [savedNotice, setSavedNotice] = useState(false);

  // Detect shared solver link (#solve=...) on load
  useEffect(() => {
    const shared = decodePuzzleFromHash();
    if (shared) {
      setConfig({ ...DEFAULT_CONFIG, ...shared });
      setIsSharedSolverMode(true);
      setRoute('solve');
    }
  }, []);

  const puzzle = useMemo(() => generatePuzzle(config), [config]);

  const handleChangeConfig = (patch: Partial<PuzzleConfig>) => {
    setConfig((prev) => ({ ...prev, ...patch }));
    setSavedNotice(false);
  };

  const handleUpdatePrefs = (patch: Partial<UserPrefs>) => {
    setPrefs((prev) => {
      const next = { ...prev, ...patch };
      savePrefs(next);
      return next;
    });
  };

  const handleSaveToLibrary = () => {
    const nextLib = upsertSavedPuzzle(config, activeSavedId);
    setLibrary(nextLib);
    if (!activeSavedId && nextLib[0]) {
      setActiveSavedId(nextLib[0].id);
    }
    setSavedNotice(true);
    window.setTimeout(() => setSavedNotice(false), 2200);
  };

  const handleOpenInCreator = (cfg: PuzzleConfig, id: string) => {
    setConfig({ ...DEFAULT_CONFIG, ...cfg });
    setActiveSavedId(id);
    setIsSharedSolverMode(false);
    setRoute('create');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleOpenInSolver = (cfg: PuzzleConfig, id: string) => {
    setConfig({ ...DEFAULT_CONFIG, ...cfg });
    setActiveSavedId(id);
    setIsSharedSolverMode(false);
    setRoute('solve');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleDuplicate = (item: SavedPuzzle) => {
    const copyConfig: PuzzleConfig = {
      ...item.config,
      title: `${item.config.title} (Copy)`,
      seedOffset: item.config.seedOffset + 1,
    };
    const nextLib = upsertSavedPuzzle(copyConfig);
    setLibrary(nextLib);
  };

  const handleDelete = (id: string) => {
    const nextLib = deleteSavedPuzzle(id);
    setLibrary(nextLib);
    if (activeSavedId === id) setActiveSavedId(undefined);
  };

  const handleImport = (cfg: PuzzleConfig) => {
    const merged: PuzzleConfig = { ...DEFAULT_CONFIG, ...cfg };
    const nextLib = upsertSavedPuzzle(merged);
    setLibrary(nextLib);
    setConfig(merged);
    setActiveSavedId(nextLib[0]?.id);
    setRoute('create');
  };

  const handleExitSharedMode = () => {
    clearPuzzleHash();
    setIsSharedSolverMode(false);
    setRoute('create');
  };

  const handleQuickPdf = () => {
    // When triggered in shared solver mode, omit answer key so solver never gets spoiled
    const opts = isSharedSolverMode
      ? { ...exportOptions, includeAnswerKey: false }
      : exportOptions;
    generatePuzzlePdf(puzzle, opts);
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#F8F9FA] text-[#181C24]">
      <TopBar
        activeRoute={route}
        onNavigate={(next) => {
          setRoute(next);
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
        onQuickPdf={handleQuickPdf}
        isSharedSolverMode={isSharedSolverMode}
        onExitSharedMode={handleExitSharedMode}
      />

      <main className="flex-1">
        {route === 'create' && !isSharedSolverMode && (
          <CreatorView
            config={config}
            puzzle={puzzle}
            onChangeConfig={handleChangeConfig}
            onSaveToLibrary={handleSaveToLibrary}
            onOpenSolver={() => {
              setRoute('solve');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            savedNotice={savedNotice}
          />
        )}

        {(route === 'solve' || isSharedSolverMode) && (
          <SolverView
            puzzle={puzzle}
            prefs={prefs}
            onUpdatePrefs={handleUpdatePrefs}
            isSharedSolverMode={isSharedSolverMode}
          />
        )}

        {route === 'library' && !isSharedSolverMode && (
          <LibraryView
            items={library}
            onOpenInCreator={handleOpenInCreator}
            onOpenInSolver={handleOpenInSolver}
            onDuplicate={handleDuplicate}
            onDelete={handleDelete}
            onImport={handleImport}
          />
        )}

        {route === 'export' && !isSharedSolverMode && (
          <ExportView
            puzzle={puzzle}
            options={exportOptions}
            onChangeOptions={(patch) =>
              setExportOptions((prev) => ({ ...prev, ...patch }))
            }
          />
        )}
      </main>

      <footer className="no-print border-t border-[#CBD2DC] mt-12">
        <div className="max-w-[1280px] mx-auto px-5 sm:px-8 py-5 flex flex-wrap items-center justify-between gap-3 text-xs font-medium text-[#2F3746]">
          <span>Squarecipher — Magic square cipher creator &amp; interactive solver</span>
          <span>Drafts save automatically in this browser</span>
        </div>
      </footer>
    </div>
  );
}
