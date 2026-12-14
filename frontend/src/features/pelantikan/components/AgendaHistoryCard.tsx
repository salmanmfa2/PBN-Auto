import type { PelantikanAgendaSummary } from '../../../types';
import { daysUntilPelantikan, formatDate } from '../utils/pelantikanHelpers';

interface AgendaHistoryCardProps {
  item: PelantikanAgendaSummary;
  canEditAgenda: boolean;
  isDeletingAny: boolean;
  onOpen: (id: string) => void;
  onDelete: (item: PelantikanAgendaSummary) => void;
}

export function AgendaHistoryCard({
  item,
  canEditAgenda,
  isDeletingAny,
  onOpen,
  onDelete,
}: AgendaHistoryCardProps) {
  const daysUntil = daysUntilPelantikan(item.tanggal_pelantikan);
  const selectionPct = item.people_count > 0
    ? Math.min(100, Math.round((item.selected_count / item.people_count) * 100))
    : 0;

  return (
    <li>
      <div className="pel-card group flex h-full flex-col justify-between overflow-hidden rounded-2xl border border-slate-800 bg-slate-950/55 transition hover:border-brand-500/50 hover:shadow-md">
        <button
          type="button"
          onClick={() => onOpen(item.id)}
          className="w-full flex-1 p-5 text-left transition group-hover:bg-slate-950/85 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-400"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-base font-bold text-slate-100 group-hover:text-brand-200">
              {formatDate(item.tanggal_pelantikan)}
            </span>
            <div className="flex flex-wrap items-center gap-1.5">
              <span
                className={`rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${
                  item.status === 'generated'
                    ? 'border-sky-500/35 bg-sky-500/15 text-sky-300'
                    : item.status === 'ready'
                      ? 'border-emerald-500/35 bg-emerald-500/15 text-emerald-300'
                      : 'border-slate-700 bg-slate-800/80 text-slate-300'
                }`}
              >
                {item.status === 'generated'
                  ? 'Sudah dibuat'
                  : item.status === 'ready'
                    ? 'Siap diproses'
                    : 'Draft'}
              </span>
              <span
                className={`rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${
                  daysUntil < 0
                    ? 'border-rose-500/30 bg-rose-500/10 text-rose-300'
                    : 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300'
                }`}
              >
                {daysUntil < 0
                  ? 'Berakhir'
                  : daysUntil === 0
                    ? 'Hari ini'
                    : `${daysUntil} Hari menuju pelantikan`}
              </span>
            </div>
          </div>

          <p className="mt-2.5 font-mono text-sm font-medium text-slate-200">
            {item.nd_undangan_pelantikan}
          </p>

          <div className="mt-4">
            <div className="flex items-center justify-between text-xs text-slate-400">
              <span>
                <strong className="font-mono text-slate-200">{item.selected_count}</strong> dari{' '}
                <span className="font-mono">{item.people_count}</span> pegawai dipilih
              </span>
              <span className="font-mono text-[11px]">{selectionPct}%</span>
            </div>
            <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-slate-800">
              <div
                className="h-full rounded-full bg-sky-400 transition-[width] duration-300"
                style={{ width: `${selectionPct}%` }}
              />
            </div>
          </div>
        </button>

        {canEditAgenda && (
          <div className="flex items-center justify-between border-t border-slate-800/90 bg-slate-900/40 px-4 py-2">
            <span className="text-[11px] text-slate-500">Klik kartu untuk mengelola</span>
            <button
              type="button"
              disabled={isDeletingAny}
              onClick={() => onDelete(item)}
              aria-label={`Hapus agenda ${item.nd_undangan_pelantikan}`}
              title="Hapus agenda"
              className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-medium text-rose-400 transition hover:bg-rose-500/10 hover:text-rose-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-400 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <svg
                aria-hidden="true"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="size-3.5"
              >
                <path d="M3 6h18" />
                <path d="M8 6V4h8v2" />
                <path d="m19 6-1 14H6L5 6" />
                <path d="M10 11v5M14 11v5" />
              </svg>
              <span>Hapus</span>
            </button>
          </div>
        )}
      </div>
    </li>
  );
}
