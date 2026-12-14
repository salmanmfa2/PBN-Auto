import { formatShortUnitEselonIILabel } from '../../../../components/performance/PerformanceVisuals';
import type { PerformanceOverviewUnitSangatIstimewa } from '../../api/performanceTypes';
import { formatReportNumber } from './reportUtils';

export function ReportUnitSangatIstimewaChart({
  items,
  columns = 1,
}: {
  items: PerformanceOverviewUnitSangatIstimewa[];
  columns?: 1 | 2;
}) {
  if (items.length === 0) {
    return (
      <p className="py-4 text-xs text-slate-500">
        Tidak ada data unit untuk filter yang dipilih.
      </p>
    );
  }

  const maxPct = Math.max(
    1,
    ...items.map((item) => Math.max(
      item.sangat_istimewa_percentage,
      item.nkp_perhitungan_sangat_istimewa_percentage ?? 0,
    )),
  );

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="mb-2 flex flex-wrap gap-x-3 gap-y-1 border-b border-slate-200 pb-1.5 text-[9px]">
        <span className="inline-flex items-center gap-1 font-semibold text-emerald-700">
          <span className="size-2 rounded-xs bg-emerald-600" aria-hidden="true" />
          NKP Akhir Sangat Istimewa
        </span>
        <span className="inline-flex items-center gap-1 font-medium text-sky-700">
          <span className="size-2 rounded-xs bg-sky-500" aria-hidden="true" />
          NKP Akhir Sebelum Koreksi (Naik)
        </span>
        <span className="inline-flex items-center gap-1 font-medium text-amber-700">
          <span className="size-2 rounded-xs bg-amber-500" aria-hidden="true" />
          NKP Akhir Sebelum Koreksi (Turun)
        </span>
      </div>

      <ul className={`grid gap-x-4 gap-y-1 ${columns === 2 ? 'grid-cols-2' : 'grid-cols-1'}`}>
        {items.map((item) => {
          const shortLabel = formatShortUnitEselonIILabel(item.label);
          const akhirPct = item.sangat_istimewa_percentage;
          const sebelumPct = item.nkp_perhitungan_sangat_istimewa_percentage ?? akhirPct;
          const akhirWidth = (akhirPct / maxPct) * 100;
          const sebelumWidth = (sebelumPct / maxPct) * 100;
          const diff = akhirPct - sebelumPct;
          const isBoosted = sebelumPct <= akhirPct;

          return (
            <li key={item.label} className="grid grid-cols-12 items-center gap-1.5 text-[9.5px]">
              <span className="col-span-4 truncate font-medium text-slate-800" title={item.label}>
                {shortLabel}
              </span>
              <div className="col-span-5 relative h-2.5 overflow-hidden rounded-full bg-slate-100">
                {isBoosted ? (
                  <>
                    <div
                      className="absolute inset-y-0 left-0 rounded-full bg-emerald-600"
                      style={{ width: `${Math.min(100, Math.max(0, akhirWidth))}%` }}
                    />
                    <div
                      className="absolute inset-y-0 left-0 rounded-full bg-sky-500"
                      style={{ width: `${Math.min(100, Math.max(0, sebelumWidth))}%` }}
                    />
                  </>
                ) : (
                  <>
                    <div
                      className="absolute inset-y-0 left-0 rounded-full bg-amber-500"
                      style={{ width: `${Math.min(100, Math.max(0, sebelumWidth))}%` }}
                    />
                    <div
                      className="absolute inset-y-0 left-0 rounded-full bg-emerald-600"
                      style={{ width: `${Math.min(100, Math.max(0, akhirWidth))}%` }}
                    />
                  </>
                )}
              </div>
              <span className="col-span-3 text-right font-mono text-[9px] font-semibold tabular-nums text-slate-800">
                {formatReportNumber(akhirPct)}%
                {Math.abs(diff) >= 0.05 && (
                  <span className={diff > 0 ? 'ml-1 text-emerald-700' : 'ml-1 text-amber-700'}>
                    ({diff > 0 ? '+' : '−'}{formatReportNumber(Math.abs(diff))})
                  </span>
                )}
              </span>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
