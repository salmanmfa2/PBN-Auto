import { Spinner } from '../Spinner';

export function PerformanceRefreshBar({
  title,
  detail,
  className = '',
}: {
  title: string;
  detail?: string;
  className?: string;
}) {
  return (
    <section
      role="status"
      aria-live="polite"
      data-refresh-state="loading"
      className={`perf-panel sticky top-20 z-30 overflow-hidden rounded-2xl border border-sky-500/40 bg-slate-900/95 px-4 py-3 shadow-lg backdrop-blur-md ${className}`}
    >
      <div className="flex flex-wrap items-center gap-2.5">
        <Spinner size="sm" />
        <h2 className="text-xs font-semibold text-sky-100">{title}</h2>
        {detail && (
          <p className="text-[11px] leading-relaxed text-slate-400">{detail}</p>
        )}
      </div>
      <div
        role="progressbar"
        aria-label="Memperbarui data Analisis Kinerja"
        className="mt-2.5 h-1 overflow-hidden rounded-full bg-slate-800"
      >
        <div className="h-full w-1/3 animate-pulse rounded-full bg-sky-400" />
      </div>
    </section>
  );
}

export function PerformanceStaleOverlay({ label }: { label: string }) {
  return (
    <div
      role="status"
      aria-live="polite"
      aria-label={label}
      className="pointer-events-none absolute inset-0 z-10 flex items-start justify-center rounded-2xl bg-slate-950/45 pt-20 backdrop-blur-[1px]"
    >
      <span className="inline-flex items-center gap-2 rounded-full border border-sky-400/45 bg-slate-900/95 px-4 py-2 text-xs font-semibold text-sky-100 shadow-xl">
        <Spinner size="sm" />
        {label}
      </span>
    </div>
  );
}
