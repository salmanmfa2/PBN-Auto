import type {
  FlightEstimateCalculateResponse,
  ForceMode,
  PriceSource,
  TripDirection,
} from '../types';
import {
  computeDisplayedTotals,
  formatDuration,
  formatIdr,
  formatKm,
} from '../utils/formatters';

interface CostBreakdownPanelProps {
  result: FlightEstimateCalculateResponse | null;
  tripDirection: TripDirection;
  pax: number;
  isCalculating: boolean;
  onRecalculate: (options: { forceMode?: ForceMode; forceRefresh?: boolean }) => void;
}

function getSourceBadge(
  source: PriceSource,
  cacheAgeDays: number | null,
  isStale?: boolean,
): { label: string; className: string } {
  if (source === 'live') {
    return {
      label: 'Live Google Flights',
      className: 'border-emerald-500/40 bg-emerald-500/15 text-emerald-200',
    };
  }
  if (source === 'cache') {
    const ageText = cacheAgeDays && cacheAgeDays > 0 ? ` (${cacheAgeDays} hari lalu)` : ' (hari ini)';
    if (isStale) {
      return {
        label: `Cache > 7 hari${ageText}`,
        className: 'border-amber-500/50 bg-amber-500/20 text-amber-200',
      };
    }
    return {
      label: `Cache DB${ageText}`,
      className: 'border-sky-500/40 bg-sky-500/15 text-sky-200',
    };
  }
  if (source === 'fallback') {
    return {
      label: 'Estimasi Jarak (Fallback)',
      className: 'border-amber-500/40 bg-amber-500/15 text-amber-200',
    };
  }
  return {
    label: 'Formula Jarak',
    className: 'border-slate-600 bg-slate-800 text-slate-300',
  };
}

export function CostBreakdownPanel({
  result,
  tripDirection,
  pax,
  isCalculating,
  onRecalculate,
}: CostBreakdownPanelProps) {
  if (!result) {
    return (
      <section className="ih-panel flex flex-col items-center justify-center rounded-2xl border border-dashed border-slate-700 bg-slate-900/60 p-8 text-center">
        <p className="text-sm font-bold text-slate-200">Siap Menghitung Estimasi</p>
        <p className="mt-1.5 max-w-sm text-xs leading-5 text-slate-400">
          Pilih Unit Kerja Asal dan Tujuan, atur arah serta jumlah orang, lalu klik{' '}
          <strong className="text-sky-300">Hitung Estimasi</strong>.
        </p>
      </section>
    );
  }

  const displayed = computeDisplayedTotals(result.totals, tripDirection, pax);
  const flightLeg = result.legs.find((leg) => leg.kind === 'flight');
  const isFlightStale = Boolean(flightLeg?.is_stale);
  const canRefreshFlight =
    result.mode === 'flight'
    && flightLeg !== undefined
    && result.quota.api_configured
    && result.quota.calls_remaining > 0;

  return (
    <section className="ih-panel flex flex-col gap-4 rounded-2xl border border-slate-800 bg-slate-900/75 p-4 sm:p-5">
      <div className="rounded-2xl border border-sky-500/35 bg-gradient-to-br from-sky-500/15 via-sky-500/10 to-slate-950/80 p-4">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-wider text-sky-300">
              Total Estimasi ({tripDirection === 'two_way' ? '2 Arah / PP' : '1 Arah'} · {pax} org)
            </p>
            <p data-testid="grand-total-idr" className="mt-1.5 font-mono text-2xl font-extrabold tabular-nums text-white sm:text-3xl">
              {formatIdr(displayed.grandTotal)}
            </p>
          </div>

          {result.mode === 'train' && result.can_compare_flight && (
            <button
              type="button"
              disabled={isCalculating}
              onClick={() => onRecalculate({ forceMode: 'flight' })}
              className="rounded-xl border border-sky-400/40 bg-sky-500/20 px-3 py-1.5 text-xs font-bold text-sky-200 transition hover:bg-sky-500/30 disabled:opacity-50"
            >
              Bandingkan dengan Pesawat
            </button>
          )}
          {result.mode === 'flight'
            && result.origin_unit.region === 'Jawa'
            && result.dest_unit.region === 'Jawa' && (
              <button
                type="button"
                disabled={isCalculating}
                onClick={() => onRecalculate({ forceMode: 'auto' })}
                className="rounded-xl border border-emerald-400/40 bg-emerald-500/20 px-3 py-1.5 text-xs font-bold text-emerald-200 transition hover:bg-emerald-500/30 disabled:opacity-50"
              >
                Kembali ke Kereta
              </button>
          )}
        </div>

        <div className="mt-3 grid grid-cols-2 gap-2 border-t border-slate-800/80 pt-3 text-xs">
          <div>
            <span className="text-slate-400">Per Orang (1 Arah)</span>
            <p className="font-mono font-bold text-slate-100">{formatIdr(displayed.perPaxOneWay)}</p>
          </div>
          <div>
            <span className="text-slate-400">Per Orang (2 Arah)</span>
            <p className="font-mono font-bold text-slate-100">{formatIdr(displayed.perPaxTwoWay)}</p>
          </div>
        </div>

        {displayed.economyGrandTotal !== null && (
          <p className="mt-2 text-[11px] text-emerald-300">
            Referensi Kereta Ekonomi mulai dari{' '}
            <strong className="font-mono">{formatIdr(displayed.economyGrandTotal)}</strong> (Eksekutif ditampilkan di atas).
          </p>
        )}
      </div>

      {isFlightStale && flightLeg && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-amber-500/45 bg-amber-500/15 px-3 py-2.5 text-xs text-amber-100">
          <span>
            <strong>Data berumur {flightLeg.cache_age_days} hari (&gt; 7 hari).</strong> Kuota API tidak dipakai otomatis; perbarui manual jika perlu harga terbaru.
          </span>
          {canRefreshFlight && (
            <button
              type="button"
              disabled={isCalculating}
              onClick={() => onRecalculate({ forceMode: 'flight', forceRefresh: true })}
              className="rounded-lg border border-amber-400/60 bg-amber-500/25 px-3 py-1 font-bold text-amber-100 transition hover:bg-amber-500/40 disabled:opacity-50"
            >
              Perbarui Harga (1 Kuota)
            </button>
          )}
        </div>
      )}

      {result.fallback_notice && (
        <div className="rounded-xl border border-amber-500/35 bg-amber-500/10 px-3 py-2 text-xs text-amber-200">
          {result.fallback_notice}
        </div>
      )}

      <div className="space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400">
            Rincian Segmen (1 Arah / Orang)
          </h3>
          {canRefreshFlight && !isFlightStale && (
            <button
              type="button"
              disabled={isCalculating}
              onClick={() => onRecalculate({ forceMode: 'flight', forceRefresh: true })}
              className="rounded-lg border border-slate-700 bg-slate-950/80 px-2.5 py-1 text-[11px] font-semibold text-sky-300 transition hover:border-sky-500/50 hover:bg-slate-800 disabled:opacity-50"
            >
              Sync / Refresh Harga
            </button>
          )}
        </div>

        {result.legs.map((leg, idx) => {
          const badge = getSourceBadge(leg.source, leg.cache_age_days, leg.is_stale);
          return (
            <div key={`${leg.kind}-${idx}`} className="rounded-xl border border-slate-800 bg-slate-950/75 p-3">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-xs font-bold text-slate-100">{leg.label}</span>
                    <span className={`rounded-full border px-2 py-0.5 text-[10px] font-semibold ${badge.className}`}>
                      {badge.label}
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-slate-300">
                    {leg.from_name} → {leg.to_name}
                  </p>
                  <p className="mt-1 text-[11px] text-slate-400">
                    Jarak: <span className="font-mono text-slate-200">{formatKm(leg.distance_km)}</span>
                    {leg.airline && ` · ${leg.airline}`}
                    {leg.stops !== null && ` · ${leg.stops === 0 ? 'Langsung' : `${leg.stops} transit`}`}
                    {leg.duration_min !== null && ` · ${formatDuration(leg.duration_min)}`}
                  </p>
                  {leg.notes && <p className="mt-1 text-[11px] text-slate-400">{leg.notes}</p>}
                </div>

                <div className="text-right">
                  <p className="font-mono text-sm font-bold text-slate-100">
                    {formatIdr(leg.cost_one_way_per_pax_idr)}
                  </p>
                  <a
                    href={leg.external_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-1 inline-block text-[11px] font-semibold text-sky-400 hover:text-sky-300"
                  >
                    {leg.external_label} ↗
                  </a>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
