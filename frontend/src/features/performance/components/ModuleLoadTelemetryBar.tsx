import {
  MODULE_LOAD_TASK_LABELS,
  type ModuleLoadTasks,
} from '../utils/performanceConstants';
import { formatLoadTime } from '../utils/performanceFormatters';

interface ModuleLoadTelemetryBarProps {
  tasks: ModuleLoadTasks;
  elapsedMs: number;
  durationMs: number | null;
  contentColumnClass: string;
}

export function ModuleLoadTelemetryBar({
  tasks,
  elapsedMs,
  durationMs,
  contentColumnClass,
}: ModuleLoadTelemetryBarProps) {
  const completedTasks = Object.values(tasks)
    .filter((task) => task.status !== 'loading').length;
  const progress = Math.round(
    (completedTasks / Object.keys(tasks).length) * 100,
  );
  const hasError = Object.values(tasks)
    .some((task) => task.status === 'failed');
  const isInProgress = durationMs === null;

  if (!isInProgress && !hasError) return null;

  return (
    <section
      className={`perf-panel rounded-2xl border border-slate-800 bg-slate-900/95 px-4 py-3 shadow-lg backdrop-blur-md ${
        isInProgress ? 'sticky top-20 z-30' : ''
      } ${contentColumnClass}`}
      aria-busy={isInProgress}
      aria-label="Proses pemuatan awal Analisis Kinerja"
      data-load-state={isInProgress ? 'loading' : 'failed'}
      role="status"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <span
            className={`size-2 rounded-full ${
              isInProgress ? 'animate-pulse bg-sky-400' : 'bg-rose-400'
            }`}
          />
          <h2 className="text-xs font-semibold text-slate-200">
            {isInProgress
              ? 'Memuat modul Analisis Kinerja'
              : 'Sebagian modul Analisis Kinerja gagal dimuat'}
          </h2>
          <span className="font-mono text-xs text-slate-400">
            ·{' '}
            {isInProgress
              ? `Berjalan ${formatLoadTime(elapsedMs)}`
              : `Selesai dalam ${formatLoadTime(durationMs ?? 0)}`}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {MODULE_LOAD_TASK_LABELS.map(({ id, label }) => {
            const task = tasks[id];
            const badgeClass =
              task.status === 'failed'
                ? 'border-rose-500/35 bg-rose-500/10 text-rose-300'
                : task.status === 'complete'
                  ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300'
                  : 'border-slate-700 bg-slate-800/70 text-slate-400';
            return (
              <span
                key={id}
                title={task.error ?? undefined}
                className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-[11px] font-medium ${badgeClass}`}
              >
                <span>{label}</span>
                <span className="font-mono opacity-85">
                  {task.status === 'loading'
                    ? '…'
                    : task.status === 'failed'
                      ? `Gagal (${formatLoadTime(task.durationMs ?? 0)})`
                      : formatLoadTime(task.durationMs ?? 0)}
                </span>
              </span>
            );
          })}

          <span className="ml-1 font-mono text-xs font-semibold text-slate-400">
            {completedTasks}/{MODULE_LOAD_TASK_LABELS.length} · {progress}%
          </span>
        </div>
      </div>

      <div
        role="progressbar"
        aria-label="Kemajuan pemuatan awal"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={progress}
        className="mt-2.5 h-1.5 overflow-hidden rounded-full bg-slate-800"
      >
        <div
          className={`h-full rounded-full transition-[width] duration-300 ${
            isInProgress ? 'bg-sky-400' : 'bg-rose-400'
          }`}
          style={{ width: `${progress}%` }}
        />
      </div>

      {hasError && (
        <div className="mt-2 space-y-1">
          {MODULE_LOAD_TASK_LABELS.map(({ id, label }) =>
            tasks[id].error ? (
              <p key={id} className="break-words text-xs text-rose-300">
                {label}: {tasks[id].error}
              </p>
            ) : null,
          )}
        </div>
      )}
    </section>
  );
}
