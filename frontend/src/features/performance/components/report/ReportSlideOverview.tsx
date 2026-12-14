import type { PerformanceReportSummaryResponse } from '../../api/performanceTypes';
import { ReportSlideFrame } from './ReportSlideFrame';
import {
  deltaToneClass,
  formatCompactGovernanceDelta,
  formatKpiDelta,
  formatReportNumber,
  formatReportPercent,
  formatSignedDelta,
} from './reportUtils';

export function ReportSlideOverview({
  summary,
}: {
  summary: PerformanceReportSummaryResponse;
}) {
  const { kpi, status_rows: statusRows, correction, governance } = summary;
  const kpiCards = [
    { label: 'Jumlah Pegawai', value: formatReportNumber(kpi.employee_count), delta: formatKpiDelta(kpi.comparison.employee_count, true), highlight: true },
    { label: 'Rata-rata NPK', value: formatReportNumber(kpi.average_npk), delta: formatKpiDelta(kpi.comparison.average_npk), highlight: false },
    { label: 'Rata-rata NKP Awal', value: formatReportNumber(kpi.average_nkp_awal), delta: formatKpiDelta(kpi.comparison.average_nkp_awal), highlight: false },
    { label: 'Rata-rata NKP Akhir Sebelum Koreksi', value: formatReportNumber(kpi.average_nkp_perhitungan), delta: formatKpiDelta(kpi.comparison.average_nkp_perhitungan), highlight: false },
    { label: 'Rata-rata NKP Akhir', value: formatReportNumber(kpi.average_nkp_akhir), delta: formatKpiDelta(kpi.comparison.average_nkp_akhir), highlight: true },
  ];

  return (
    <ReportSlideFrame
      quarter={summary.quarter}
      year={summary.year}
      unitLabel={summary.unit_label}
      eselonLabel={summary.eselon_label}
      generatedBy={summary.generated_by}
      generatedAt={summary.generated_at}
      slideNumber={1}
      showFilterPills
    >
      {/* Zone 1A: 5 KPI Cards */}
      <section className="grid shrink-0 grid-cols-5 gap-2.5">
        {kpiCards.map((card) => (
          <div
            key={card.label}
            className={`rounded-lg border px-3 py-2 ${
              card.highlight
                ? 'border-[#0070C0]/40 bg-sky-50/75'
                : 'border-slate-300 bg-slate-50/80'
            }`}
          >
            <p className="text-[9px] font-bold uppercase leading-tight tracking-wide text-slate-600">
              {card.label}
            </p>
            <p className="mt-1 font-mono text-xl font-bold tabular-nums text-slate-900">
              {card.value}
            </p>
            {card.delta.text && (
              <p className={`mt-0.5 text-[9.5px] font-semibold ${deltaToneClass(card.delta.tone)}`}>
                {card.delta.text}
              </p>
            )}
          </div>
        ))}
      </section>

      {/* Zone 1B (Left ~58%) & Zone 1C (Right ~42%) */}
      <div className="grid min-h-0 flex-1 grid-cols-12 gap-3">
        <section className="col-span-7 flex min-h-0 flex-col rounded-lg border border-slate-300 bg-white p-3">
          <div className="shrink-0">
            <h3 className="text-xs font-bold uppercase tracking-wide text-[#002060]">
              Perbandingan Status NKP Akhir
            </h3>
            <p className="text-[10px] text-slate-500">
              {summary.previous_period ? `${summary.previous_period} (NKP Akhir)` : 'Q-1'} vs NKP Akhir Sebelum Koreksi vs NKP Akhir {summary.period}
            </p>
          </div>

          <div className="mt-2 overflow-hidden rounded-md border border-slate-200">
            <table className="w-full text-left text-[10.5px]">
              <thead className="bg-[#002060] text-[9.5px] uppercase tracking-wider text-white">
                <tr>
                  <th className="px-2.5 py-1.5 font-semibold">Status</th>
                  <th className="px-2 py-1.5 text-right font-semibold">
                    {summary.previous_period ?? 'Q-1'}
                  </th>
                  <th className="px-2 py-1.5 text-right font-semibold">
                    NKP Akhir Sblm Koreksi
                  </th>
                  <th className="px-2 py-1.5 text-right font-semibold">NKP Akhir</th>
                  <th className="px-2.5 py-1.5 text-right font-semibold">Δ vs Q-1</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {statusRows.map((row) => {
                  const delta = formatSignedDelta(row.delta_vs_previous_pp, ' pp');
                  return (
                    <tr key={row.status} className="even:bg-slate-50/70">
                      <td className="px-2.5 py-1.5 font-semibold text-slate-800">
                        {row.status}
                      </td>
                      <td className="px-2 py-1.5 text-right font-mono tabular-nums text-slate-600">
                        {formatReportPercent(row.previous_percentage)}
                      </td>
                      <td className="px-2 py-1.5 text-right font-mono tabular-nums text-sky-700">
                        {formatReportPercent(row.before_correction_percentage)}
                      </td>
                      <td className="px-2 py-1.5 text-right font-mono font-bold tabular-nums text-slate-900">
                        {formatReportPercent(row.current_percentage)}
                      </td>
                      <td className={`px-2.5 py-1.5 text-right font-mono font-semibold tabular-nums ${deltaToneClass(delta.tone)}`}>
                        {row.delta_vs_previous_pp === null
                          ? '—'
                          : delta.text.replace(' vs Q-1', '')}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <div className="mt-2.5 space-y-1.5">
            {statusRows.slice(0, 4).map((row) => (
              <div key={`bar-${row.status}`} className="grid grid-cols-12 items-center gap-2 text-[9.5px]">
                <span className="col-span-3 truncate font-medium text-slate-700">{row.status}</span>
                <div className="col-span-9 space-y-0.5">
                  <div className="flex h-1.5 overflow-hidden rounded-full bg-slate-100">
                    <div
                      className="h-full rounded-full bg-sky-500/80"
                      style={{ width: `${Math.min(100, row.before_correction_percentage)}%` }}
                    />
                  </div>
                  <div className="flex h-1.5 overflow-hidden rounded-full bg-slate-100">
                    <div
                      className="h-full rounded-full bg-emerald-600"
                      style={{ width: `${Math.min(100, row.current_percentage)}%` }}
                    />
                  </div>
                </div>
              </div>
            ))}
          </div>
        </section>

        <div className="col-span-5 flex min-h-0 flex-col gap-2">
          <section className="flex flex-1 flex-col justify-between rounded-lg border border-slate-300 bg-white p-3">
            <div>
              <h3 className="text-xs font-bold uppercase tracking-wide text-[#002060]">
                Dampak Nilai Koreksi
              </h3>
              <p className="mt-1 text-xs font-bold text-slate-900">
                Total Terkoreksi: {formatReportNumber(correction.count)} pegawai ({formatReportPercent(correction.percentage)})
              </p>
              <div className="mt-1 flex items-center gap-4 text-[10.5px] text-slate-600">
                <span>Koreksi (+): <strong className="text-emerald-700">{formatReportNumber(correction.positive_count)}</strong></span>
                <span>Koreksi (−): <strong className="text-rose-700">{formatReportNumber(correction.negative_count)}</strong></span>
              </div>

              <div className="mt-2.5 grid grid-cols-2 gap-2">
                <div className="rounded-md border border-emerald-200 bg-emerald-50/80 p-2">
                  <p className="text-[9px] font-bold uppercase leading-tight text-emerald-800">
                    Naik ke Sangat Istimewa
                  </p>
                  <p className="mt-0.5 font-mono text-lg font-bold tabular-nums text-emerald-700">
                    +{formatReportNumber(correction.upgraded_to_sangat_istimewa_count)}
                  </p>
                </div>
                <div className="rounded-md border border-amber-200 bg-amber-50/80 p-2">
                  <p className="text-[9px] font-bold uppercase leading-tight text-amber-800">
                    Turun dari Sangat Istimewa
                  </p>
                  <p className="mt-0.5 font-mono text-lg font-bold tabular-nums text-amber-700">
                    −{formatReportNumber(correction.downgraded_from_sangat_istimewa_count)}
                  </p>
                </div>
              </div>
            </div>

            <div className="mt-2 border-t border-slate-200 pt-2">
              <p className="text-[9px] font-bold uppercase tracking-wider text-slate-500">
                Top 3 Unit (% Pegawai Terkoreksi)
              </p>
              {correction.top_corrected_units.length === 0 ? (
                <p className="mt-1 text-[10px] text-slate-500">Tidak ada koreksi aktif.</p>
              ) : (
                <ol className="mt-1 space-y-0.5 text-[10px] text-slate-800">
                  {correction.top_corrected_units.map((unit, idx) => (
                    <li key={unit.label} className="flex items-center justify-between gap-2">
                      <span className="truncate font-medium">
                        {idx + 1}. {unit.label}
                      </span>
                      <span className="shrink-0 font-mono font-semibold text-[#002060]">
                        {formatReportPercent(unit.correction_percentage)} ({unit.correction_count}/{unit.employee_count})
                      </span>
                    </li>
                  ))}
                </ol>
              )}
            </div>
          </section>

          <section className="shrink-0 rounded-lg border border-slate-300 bg-slate-50/90 px-3 py-1.5">
            <p className="text-[8.5px] font-bold uppercase tracking-wider text-slate-500">
              Faktor Pengurang / Kepatuhan
            </p>
            <div className="mt-0.5 flex items-center justify-between gap-2 text-[10px] font-semibold text-slate-800">
              <span>
                Hukdis: <strong className={governance.hukdis_count > 0 ? 'text-rose-700' : 'text-slate-900'}>{formatReportNumber(governance.hukdis_count)}</strong>
                <span className="text-slate-500">{formatCompactGovernanceDelta(governance.hukdis_delta)}</span>
              </span>
              <span>
                Pelanggaran: <strong className={governance.dampak_pelanggaran_count > 0 ? 'text-rose-700' : 'text-slate-900'}>{formatReportNumber(governance.dampak_pelanggaran_count)}</strong>
                <span className="text-slate-500">{formatCompactGovernanceDelta(governance.dampak_pelanggaran_delta)}</span>
              </span>
              <span>
                Perilaku: <strong className={governance.dampak_perilaku_count > 0 ? 'text-rose-700' : 'text-slate-900'}>{formatReportNumber(governance.dampak_perilaku_count)}</strong>
                <span className="text-slate-500">{formatCompactGovernanceDelta(governance.dampak_perilaku_delta)}</span>
              </span>
            </div>
          </section>
        </div>
      </div>
    </ReportSlideFrame>
  );
}
