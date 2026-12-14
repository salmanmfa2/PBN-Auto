import type { ReactNode } from 'react';

interface ResponsiveDataViewProps {
  mode: 'cards' | 'table';
  onChangeMode: (mode: 'cards' | 'table') => void;
  countLabel?: string;
  rightSlot?: ReactNode;
  cardContent: ReactNode;
  tableContent: ReactNode;
}

export function ResponsiveDataView({
  mode,
  onChangeMode,
  countLabel,
  rightSlot,
  cardContent,
  tableContent,
}: ResponsiveDataViewProps) {
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <div
            role="group"
            aria-label="Mode tampilan data"
            className="mobile-pill inline-flex rounded-xl border border-slate-700/80 bg-slate-950/75 p-0.5"
          >
            <button
              type="button"
              aria-pressed={mode === 'cards'}
              onClick={() => onChangeMode('cards')}
              className={`min-h-[40px] rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                mode === 'cards'
                  ? 'bg-sky-500 text-white shadow-xs'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              Kartu
            </button>
            <button
              type="button"
              aria-pressed={mode === 'table'}
              onClick={() => onChangeMode('table')}
              className={`min-h-[40px] rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                mode === 'table'
                  ? 'bg-sky-500 text-white shadow-xs'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              Tabel
            </button>
          </div>
          {countLabel && (
            <span className="text-xs font-medium text-slate-400">{countLabel}</span>
          )}
        </div>
        {rightSlot}
      </div>

      {mode === 'cards' ? cardContent : tableContent}
    </div>
  );
}
