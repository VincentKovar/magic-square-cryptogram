import { Download } from 'lucide-react';

export type AppRoute = 'create' | 'solve' | 'library' | 'export';

interface TopBarProps {
  activeRoute: AppRoute;
  onNavigate: (route: AppRoute) => void;
  onQuickPdf: () => void;
  isSharedSolverMode: boolean;
  onExitSharedMode: () => void;
}

export function TopBar({
  activeRoute,
  onNavigate,
  onQuickPdf,
  isSharedSolverMode,
  onExitSharedMode,
}: TopBarProps) {
  const navItems: Array<{ id: AppRoute; label: string }> = [
    { id: 'create', label: 'Create' },
    { id: 'solve', label: 'Solve' },
    { id: 'library', label: 'Library' },
    { id: 'export', label: 'Export' },
  ];

  return (
    <header className="no-print sticky top-0 z-30 bg-[#FFFFFF]/95 backdrop-blur border-b border-[#E2E6EC]">
      <div className="max-w-[1280px] mx-auto px-5 sm:px-8 h-16 flex items-center justify-between gap-8">
        <button
          type="button"
          onClick={() => (isSharedSolverMode ? onExitSharedMode() : onNavigate('create'))}
          className="font-display text-xl font-bold tracking-tight text-[#0F131A] whitespace-nowrap shrink-0 cursor-pointer hover:text-[#1E40AF] transition-colors"
        >
          Squarecipher
        </button>

        <nav
          aria-label="Primary navigation"
          className="flex items-center gap-5 sm:gap-7 text-sm font-medium overflow-x-auto no-scrollbar"
        >
          {isSharedSolverMode ? (
            <>
              <span className="text-[#0F131A] border-b-2 border-[#1E40AF] py-1 whitespace-nowrap shrink-0">
                Solve Puzzle
              </span>
              <button
                type="button"
                onClick={onExitSharedMode}
                className="text-[#2F3746] hover:text-[#0F131A] py-1 whitespace-nowrap shrink-0 cursor-pointer transition-colors"
              >
                Create Your Own
              </button>
            </>
          ) : (
            navItems.map((item) => {
              const isActive = activeRoute === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onNavigate(item.id)}
                  className={`py-1 whitespace-nowrap shrink-0 cursor-pointer transition-colors border-b-2 ${
                    isActive
                      ? 'text-[#0F131A] border-[#1E40AF] font-semibold'
                      : 'text-[#2F3746] border-transparent hover:text-[#0F131A]'
                  }`}
                >
                  {item.label}
                </button>
              );
            })
          )}
        </nav>

        <div className="shrink-0">
          <button
            type="button"
            onClick={onQuickPdf}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs sm:text-sm font-semibold text-white bg-[#1E40AF] hover:bg-[#1D4ED8] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Download PDF</span>
          </button>
        </div>
      </div>
    </header>
  );
}
