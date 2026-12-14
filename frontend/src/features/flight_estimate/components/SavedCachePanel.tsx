import { useState } from 'react';
import { ResponsiveDataView } from '../../../components/mobile/ResponsiveDataView';
import { useViewport } from '../../../hooks/useViewport';
import type { FlightApiQuota, FlightPriceCacheItem } from '../types';
import { formatDuration, formatIdr } from '../utils/formatters';

interface SavedCachePanelProps {
  items: FlightPriceCacheItem[];
  staleCount: number;
  quota: FlightApiQuota | null;
  refreshingId: number | null;
  onRefresh: (cacheId: number) => void;
  onDelete: (cacheId: number) => void;
}

function formatShortDate(iso: string): string {
  const parsed = new Date(iso);
  if (Number.isNaN(parsed.getTime())) return iso.slice(0, 10);
  return parsed.toLocaleDateString('id-ID', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

export function SavedCachePanel({
  items,
  staleCount,
  quota,
  refreshingId,
  onRefresh,
  onDelete,
}: SavedCachePanelProps) {
  const { isMobile } = useViewport();
  const [viewMode, setViewMode] = useState<'cards' | 'table'>('cards');
  const canRefresh = Boolean(quota?.api_configured && quota.calls_remaining > 0);

  return (
    <section className="ih-panel rounded-2xl border border-slate-800 bg-slate-900/75 p-4 sm:p-5">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="text-sm font-bold text-slate-100">
            Cache Tarif Penerbangan Tersimpan ({items.length})
          </h3>
          <p className="mt-0.5 text-xs text-slate-400">
            Rute di bawah ini digunakan ulang tanpa memotong kuota SerpApi kecuali diperbarui manual.
          </p>
        </div>

        {staleCount > 0 && (
          <span className="rounded-full border border-amber-500/45 bg-amber-500/15 px-3 py-1 text-xs font-semibold text-amber-200">
            {staleCount} rute berumur &gt; 7 hari
          </span>
        )}
      </div>

      {items.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-700 bg-slate-950/60 p-6 text-center text-xs text-slate-400">
          Belum ada tarif penerbangan tersimpan. Hitung estimasi rute pesawat terlebih dahulu untuk mengisi cache.
        </div>
      ) : isMobile ? (
        <ResponsiveDataView
          mode={viewMode}
          onChangeMode={setViewMode}
          countLabel={`${items.length} rute`}
          cardContent={(
            <div className="space-y-2.5">
              {items.map((item) => {
                const isRefreshing = refreshingId === item.id;
                return (
                  <article key={item.id} className="mobile-card space-y-2 rounded-xl border border-slate-800 bg-slate-950/70 p-3.5 text-xs">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="font-mono text-sm font-bold text-sky-300">
                          {item.origin_iata} → {item.dest_iata}
                        </p>
                        <p className="text-[11px] text-slate-400">
                          {item.origin_airport_name} → {item.dest_airport_name}
                        </p>
                      </div>
                      <span className="font-mono text-sm font-bold text-slate-100">
                        {formatIdr(item.min_price_idr)}
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-300">
                      {item.cheapest_airline ?? 'Komersial'} · {item.stops === 0 ? 'Langsung' : `${item.stops ?? 0} transit`} · {formatDuration(item.duration_min)}
                    </p>
                    <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-800/70 pt-2">
                      {item.is_stale ? (
                        <span className="rounded-full border border-amber-500/45 bg-amber-500/20 px-2 py-0.5 text-[10px] font-bold text-amber-200">
                          Umur {item.age_days} hari (&gt; 7h)
                        </span>
                      ) : (
                        <span className="rounded-full border border-emerald-500/40 bg-emerald-500/15 px-2 py-0.5 text-[10px] font-semibold text-emerald-200">
                          Segar ({item.age_days} hari)
                        </span>
                      )}
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          disabled={!canRefresh || isRefreshing}
                          onClick={() => onRefresh(item.id)}
                          className="min-h-[36px] rounded-lg border border-slate-700 bg-slate-900 px-3 py-1 text-[11px] font-semibold text-sky-300 disabled:opacity-40"
                        >
                          {isRefreshing ? 'Menyinkronkan…' : item.is_stale ? 'Perbarui' : 'Refresh'}
                        </button>
                        <button
                          type="button"
                          onClick={() => onDelete(item.id)}
                          className="min-h-[36px] rounded-lg border border-slate-700 px-3 py-1 text-[11px] text-rose-300"
                        >
                          Hapus
                        </button>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
          tableContent={(
            <div className="overflow-x-auto rounded-xl border border-slate-800">
              <table className="min-w-full border-collapse text-xs">
                <thead className="bg-slate-950/90 text-[11px] uppercase tracking-wider text-slate-400">
                  <tr>
                    <th className="border-b border-slate-800 px-3 py-2.5 text-left">Rute Bandara</th>
                    <th className="border-b border-slate-800 px-3 py-2.5 text-left">Maskapai & Info</th>
                    <th className="border-b border-slate-800 px-3 py-2.5 text-right">Tarif Terendah</th>
                    <th className="border-b border-slate-800 px-3 py-2.5 text-left">Diambil & Umur</th>
                    <th className="border-b border-slate-800 px-3 py-2.5 text-right">Aksi</th>
                  </tr>
                </thead>
                <tbody>
                  {items.map((item) => {
                    const isRefreshing = refreshingId === item.id;
                    return (
                      <tr key={item.id} className="border-b border-slate-800/70 odd:bg-slate-950/40">
                        <td className="px-3 py-2.5">
                          <p className="font-mono font-bold text-sky-300">
                            {item.origin_iata} → {item.dest_iata}
                          </p>
                          <p className="mt-0.5 text-[11px] text-slate-400">
                            {item.origin_airport_name} → {item.dest_airport_name}
                          </p>
                        </td>
                        <td className="px-3 py-2.5 text-slate-300">
                          <p className="font-medium text-slate-200">{item.cheapest_airline ?? 'Komersial'}</p>
                          <p className="text-[11px] text-slate-400">
                            Tgl ref {item.target_date} · {item.stops === 0 ? 'Langsung' : `${item.stops ?? 0} transit`} ·{' '}
                            {formatDuration(item.duration_min)}
                          </p>
                        </td>
                        <td className="px-3 py-2.5 text-right">
                          <p className="font-mono font-bold text-slate-100">{formatIdr(item.min_price_idr)}</p>
                          <p className="text-[11px] text-slate-400">
                            Median {formatIdr(item.median_price_idr)}
                          </p>
                        </td>
                        <td className="px-3 py-2.5">
                          <p className="text-slate-200">{formatShortDate(item.fetched_at)}</p>
                          {item.is_stale ? (
                            <span className="mt-1 inline-block rounded-full border border-amber-500/45 bg-amber-500/20 px-2 py-0.5 text-[10px] font-bold text-amber-200">
                              Umur {item.age_days} hari (&gt; 7 hari)
                            </span>
                          ) : (
                            <span className="mt-1 inline-block rounded-full border border-emerald-500/40 bg-emerald-500/15 px-2 py-0.5 text-[10px] font-semibold text-emerald-200">
                              Segar ({item.age_days} hari)
                            </span>
                          )}
                        </td>
                        <td className="px-3 py-2.5 text-right">
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              disabled={!canRefresh || isRefreshing}
                              onClick={() => onRefresh(item.id)}
                              className={`rounded-lg border px-2.5 py-1 text-[11px] font-semibold transition disabled:opacity-40 ${
                                item.is_stale
                                  ? 'border-amber-400/60 bg-amber-500/20 text-amber-100 hover:bg-amber-500/35'
                                  : 'border-slate-700 bg-slate-900 text-sky-300 hover:border-sky-500/50'
                              }`}
                            >
                              {isRefreshing ? 'Menyinkronkan…' : item.is_stale ? 'Perbarui (>7h)' : 'Refresh'}
                            </button>
                            <button
                              type="button"
                              onClick={() => onDelete(item.id)}
                              className="rounded-lg border border-slate-700 px-2 py-1 text-[11px] text-rose-300 hover:bg-rose-500/15"
                            >
                              Hapus
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        />
      ) : (
        <div className="overflow-x-auto rounded-xl border border-slate-800">
          <table className="min-w-full border-collapse text-xs">
            <thead className="bg-slate-950/90 text-[11px] uppercase tracking-wider text-slate-400">
              <tr>
                <th className="border-b border-slate-800 px-3 py-2.5 text-left">Rute Bandara</th>
                <th className="border-b border-slate-800 px-3 py-2.5 text-left">Maskapai & Info</th>
                <th className="border-b border-slate-800 px-3 py-2.5 text-right">Tarif Terendah</th>
                <th className="border-b border-slate-800 px-3 py-2.5 text-left">Diambil & Umur</th>
                <th className="border-b border-slate-800 px-3 py-2.5 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody>
              {items.map((item) => {
                const isRefreshing = refreshingId === item.id;
                return (
                  <tr key={item.id} className="border-b border-slate-800/70 odd:bg-slate-950/40">
                    <td className="px-3 py-2.5">
                      <p className="font-mono font-bold text-sky-300">
                        {item.origin_iata} → {item.dest_iata}
                      </p>
                      <p className="mt-0.5 text-[11px] text-slate-400">
                        {item.origin_airport_name} → {item.dest_airport_name}
                      </p>
                    </td>
                    <td className="px-3 py-2.5 text-slate-300">
                      <p className="font-medium text-slate-200">{item.cheapest_airline ?? 'Komersial'}</p>
                      <p className="text-[11px] text-slate-400">
                        Tgl ref {item.target_date} · {item.stops === 0 ? 'Langsung' : `${item.stops ?? 0} transit`} ·{' '}
                        {formatDuration(item.duration_min)}
                      </p>
                    </td>
                    <td className="px-3 py-2.5 text-right">
                      <p className="font-mono font-bold text-slate-100">{formatIdr(item.min_price_idr)}</p>
                      <p className="text-[11px] text-slate-400">
                        Median {formatIdr(item.median_price_idr)}
                      </p>
                    </td>
                    <td className="px-3 py-2.5">
                      <p className="text-slate-200">{formatShortDate(item.fetched_at)}</p>
                      {item.is_stale ? (
                        <span className="mt-1 inline-block rounded-full border border-amber-500/45 bg-amber-500/20 px-2 py-0.5 text-[10px] font-bold text-amber-200">
                          Umur {item.age_days} hari (&gt; 7 hari)
                        </span>
                      ) : (
                        <span className="mt-1 inline-block rounded-full border border-emerald-500/40 bg-emerald-500/15 px-2 py-0.5 text-[10px] font-semibold text-emerald-200">
                          Segar ({item.age_days} hari)
                        </span>
                      )}
                    </td>
                    <td className="px-3 py-2.5 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          disabled={!canRefresh || isRefreshing}
                          onClick={() => onRefresh(item.id)}
                          className={`rounded-lg border px-2.5 py-1 text-[11px] font-semibold transition disabled:opacity-40 ${
                            item.is_stale
                              ? 'border-amber-400/60 bg-amber-500/20 text-amber-100 hover:bg-amber-500/35'
                              : 'border-slate-700 bg-slate-900 text-sky-300 hover:border-sky-500/50'
                          }`}
                        >
                          {isRefreshing ? 'Menyinkronkan…' : item.is_stale ? 'Perbarui (>7h)' : 'Refresh'}
                        </button>
                        <button
                          type="button"
                          onClick={() => onDelete(item.id)}
                          className="rounded-lg border border-slate-700 px-2 py-1 text-[11px] text-rose-300 hover:bg-rose-500/15"
                        >
                          Hapus
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
