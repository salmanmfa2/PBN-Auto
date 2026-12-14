import type { FlightEstimateHistoryItem } from '../types';
import { formatIdr } from '../utils/formatters';

interface EstimateHistoryPanelProps {
  items: FlightEstimateHistoryItem[];
  onRestore: (item: FlightEstimateHistoryItem) => void;
  onDelete: (historyId: number) => void;
  onClearAll: () => void;
}

function formatDateTime(iso: string): string {
  const parsed = new Date(iso);
  if (Number.isNaN(parsed.getTime())) return iso.slice(0, 16);
  return parsed.toLocaleString('id-ID', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function EstimateHistoryPanel({
  items,
  onRestore,
  onDelete,
  onClearAll,
}: EstimateHistoryPanelProps) {
  return (
    <section className="ih-panel rounded-2xl border border-slate-800 bg-slate-900/75 p-4 sm:p-5">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="text-sm font-bold text-slate-100">
            Riwayat Sesi & Pemulihan ({items.length})
          </h3>
          <p className="mt-0.5 text-xs text-slate-400">
            Pulihkan hasil estimasi sebelumnya seketika tanpa memotong kuota API.
          </p>
        </div>

        {items.length > 0 && (
          <button
            type="button"
            onClick={onClearAll}
            className="rounded-xl border border-rose-500/35 bg-rose-500/10 px-3 py-1.5 text-xs font-semibold text-rose-200 transition hover:bg-rose-500/20"
          >
            Bersihkan Riwayat
          </button>
        )}
      </div>

      {items.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-700 bg-slate-950/60 p-6 text-center text-xs text-slate-400">
          Belum ada riwayat perhitungan. Setiap kali Anda menekan &ldquo;Hitung Estimasi&rdquo;, sesi akan tersimpan di sini.
        </div>
      ) : (
        <div className="space-y-2.5">
          {items.map((item) => (
            <div
              key={item.id}
              className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-800 bg-slate-950/75 p-3"
            >
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-xs font-bold text-slate-100">
                    {item.origin_unit_name} → {item.dest_unit_name}
                  </span>
                  <span className="rounded-md border border-sky-500/30 bg-sky-500/15 px-1.5 py-0.5 font-mono text-[10px] font-bold text-sky-300">
                    {item.mode === 'flight' ? `${item.origin_iata}→${item.dest_iata}` : item.mode.toUpperCase()}
                  </span>
                </div>
                <p className="mt-1 text-[11px] text-slate-400">
                  {item.trip_direction === 'two_way' ? '2 Arah (PP)' : '1 Arah'} · {item.pax} org · Tgl ref{' '}
                  {item.target_date} · Disimpan {formatDateTime(item.created_at)}
                </p>
              </div>

              <div className="flex items-center gap-2">
                <span className="font-mono text-sm font-bold text-slate-100">
                  {formatIdr(item.grand_total_idr)}
                </span>
                <button
                  type="button"
                  onClick={() => onRestore(item)}
                  className="rounded-lg border border-sky-500/40 bg-sky-500/20 px-3 py-1 text-xs font-bold text-sky-200 transition hover:bg-sky-500/30"
                >
                  Pulihkan
                </button>
                <button
                  type="button"
                  onClick={() => onDelete(item.id)}
                  className="rounded-lg border border-slate-700 px-2.5 py-1 text-xs text-rose-300 hover:bg-rose-500/15"
                >
                  Hapus
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
