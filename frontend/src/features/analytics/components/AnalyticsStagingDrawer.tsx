import type { StagedPowerPoint } from '../constants';
import { ActionTooltip } from './ActionTooltip';

interface AnalyticsStagingDrawerProps {
  stagedPowerPoints: StagedPowerPoint[];
  powerPointStagingError: string | null;
  isStagingCollapsed: boolean;
  isStagingPowerPoint: boolean;
  isCombiningPowerPoints: boolean;
  onToggleCollapse: () => void;
  onClear: () => void;
  onMove: (index: number, offset: -1 | 1) => void;
  onRemove: (id: number) => void;
  onCombine: () => void;
}

export function AnalyticsStagingDrawer({
  stagedPowerPoints,
  powerPointStagingError,
  isStagingCollapsed,
  isStagingPowerPoint,
  isCombiningPowerPoints,
  onToggleCollapse,
  onClear,
  onMove,
  onRemove,
  onCombine,
}: AnalyticsStagingDrawerProps) {
  if (stagedPowerPoints.length === 0 && !powerPointStagingError) return null;

  return (
    <section className="ana-drawer fixed bottom-20 right-4 z-40 w-[min(28rem,calc(100vw-2rem))] rounded-2xl border border-slate-700 bg-slate-900/95 p-4 shadow-2xl backdrop-blur-xs">
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <span className="flex size-6 items-center justify-center rounded-lg bg-brand-500/20 font-mono text-xs font-bold text-brand-300">
            {stagedPowerPoints.length}
          </span>
          <h2 className="text-sm font-bold">
            PowerPoint staging ({stagedPowerPoints.length})
          </h2>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onToggleCollapse}
            aria-label={isStagingCollapsed ? 'Perluas panel staging' : 'Kecilkan panel staging'}
            className="rounded-lg border border-slate-700 px-2 py-1 text-[11px] font-medium text-slate-300 hover:bg-slate-800"
          >
            {isStagingCollapsed ? 'Perluas' : 'Kecilkan'}
          </button>
          <button
            type="button"
            onClick={onClear}
            disabled={isCombiningPowerPoints || isStagingPowerPoint}
            className="rounded-lg px-2 py-1 text-xs font-medium text-rose-300 hover:bg-rose-500/10 disabled:opacity-50"
          >
            Clear
          </button>
        </div>
      </div>

      {!isStagingCollapsed && (
        <>
          <p className="mt-1.5 text-xs text-slate-400">
            Generated slides are held in this browser session, not as table data.
          </p>

          <ol className="my-3 max-h-48 space-y-2 overflow-y-auto pr-0.5">
            {stagedPowerPoints.map((staged, index) => (
              <li
                key={staged.id}
                className="ana-subpanel flex items-center gap-2 rounded-xl border border-slate-800 bg-slate-950/70 p-2.5"
              >
                <span className="w-5 shrink-0 font-mono text-xs font-semibold text-slate-500">
                  {index + 1}.
                </span>
                <span className="min-w-0 flex-1 truncate text-xs font-medium text-slate-200" title={staged.label}>
                  {staged.label}
                </span>
                <button
                  type="button"
                  aria-label={`Move staged presentation ${index + 1} up`}
                  onClick={() => onMove(index, -1)}
                  disabled={index === 0 || isCombiningPowerPoints || isStagingPowerPoint}
                  className="rounded-lg px-1.5 py-1 text-xs text-slate-300 hover:bg-slate-800 disabled:opacity-30"
                >
                  ↑
                </button>
                <button
                  type="button"
                  aria-label={`Move staged presentation ${index + 1} down`}
                  onClick={() => onMove(index, 1)}
                  disabled={index === stagedPowerPoints.length - 1 || isCombiningPowerPoints || isStagingPowerPoint}
                  className="rounded-lg px-1.5 py-1 text-xs text-slate-300 hover:bg-slate-800 disabled:opacity-30"
                >
                  ↓
                </button>
                <button
                  type="button"
                  aria-label={`Remove staged presentation ${index + 1}`}
                  onClick={() => onRemove(staged.id)}
                  disabled={isCombiningPowerPoints || isStagingPowerPoint}
                  className="rounded-lg px-2 py-1 text-xs font-medium text-rose-300 hover:bg-rose-500/15 disabled:opacity-30"
                >
                  Remove
                </button>
              </li>
            ))}
          </ol>

          {powerPointStagingError && (
            <p role="alert" className="mb-3 rounded-xl border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs text-rose-300">
              {powerPointStagingError}
            </p>
          )}

          <ActionTooltip label="Combine staged presentations in order and download">
            <button
              type="button"
              aria-label={isCombiningPowerPoints ? 'Combining staged presentations' : 'Combine staged presentations in order and download'}
              title="Combine staged presentations in order and download"
              onClick={onCombine}
              disabled={stagedPowerPoints.length < 2 || isCombiningPowerPoints || isStagingPowerPoint}
              className="w-full rounded-xl bg-sky-500 px-3 py-2.5 text-xs font-semibold text-white shadow-sm transition hover:bg-sky-400 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {isCombiningPowerPoints ? 'Combining…' : 'Combine & Download'}
            </button>
          </ActionTooltip>
        </>
      )}
    </section>
  );
}
