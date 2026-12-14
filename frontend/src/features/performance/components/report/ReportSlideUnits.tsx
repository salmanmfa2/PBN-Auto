import { formatShortUnitEselonIILabel } from '../../../../components/performance/PerformanceVisuals';
import type {
  PerformanceOverviewUnitNpkMaksimal,
  PerformanceReportSummaryResponse,
} from '../../api/performanceTypes';
import { ReportSlideFrame } from './ReportSlideFrame';
import { ReportUnitSangatIstimewaChart } from './ReportUnitSangatIstimewaChart';
import { formatReportNumber, formatReportPercent } from './reportUtils';

function NpkRankingList({
  title,
  units,
  tone,
}: {
  title: string;
  units: PerformanceOverviewUnitNpkMaksimal[];
  tone: 'top' | 'lowest';
}) {
  const accent = tone === 'top' ? 'text-emerald-700' : 'text-amber-700';
  const badge = tone === 'top' ? 'border-emerald-300 bg-emerald-50 text-emerald-800' : 'border-amber-300 bg-amber-50 text-amber-800';

  return (
    <div>
      <p className={`text-[10px] font-bold uppercase tracking-wide ${accent}`}>{title}</p>
      {units.length === 0 ? (
        <p className="mt-1.5 text-[10px] text-slate-500">Tidak ada unit dengan nilai &gt; 0%.</p>
      ) : (
        <ol className="mt-1.5 space-y-1">
          {units.map((unit, idx) => (
            <li
              key={`${tone}-${unit.label}`}
              className="flex items-center justify-between gap-2 rounded-md border border-slate-200 bg-slate-50/70 px-2 py-1 text-[10px]"
            >
              <div className="flex min-w-0 items-center gap-1.5">
                <span className={`flex size-4 shrink-0 items-center justify-center rounded border font-mono text-[9px] font-bold ${badge}`}>
                  {idx + 1}
                </span>
                <span className="truncate font-semibold text-slate-800" title={unit.label}>
                  {formatShortUnitEselonIILabel(unit.label)}
                </span>
              </div>
              <span className="shrink-0 font-mono text-[9.5px] font-bold tabular-nums text-slate-900">
                {formatReportPercent(unit.npk_maksimal_percentage)}
                <span className="ml-1 font-normal text-slate-500">
                  ({unit.npk_maksimal_count}/{unit.employee_count})
                </span>
              </span>
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}

export function ReportSlideUnits({
  summary,
  overflowUnitChart,
}: {
  summary: PerformanceReportSummaryResponse;
  overflowUnitChart: boolean;
}) {
  const unitColumns = summary.unit_sangat_istimewa.length > 14 ? 2 : 1;

  return (
    <ReportSlideFrame
      quarter={summary.quarter}
      year={summary.year}
      unitLabel={summary.unit_label}
      eselonLabel={summary.eselon_label}
      generatedBy={summary.generated_by}
      generatedAt={summary.generated_at}
      slideNumber={2}
      showFilterPills={false}
    >
      <div className="grid min-h-0 flex-1 grid-cols-12 gap-3">
        {!overflowUnitChart && (
          <section className="col-span-7 flex min-h-0 flex-col rounded-lg border border-slate-300 bg-white p-3">
            <h3 className="mb-1 text-xs font-bold uppercase tracking-wide text-[#002060]">
              Dampak Koreksi pada &ldquo;Sangat Istimewa&rdquo; per Unit Eselon II
            </h3>
            <ReportUnitSangatIstimewaChart
              items={summary.unit_sangat_istimewa}
              columns={unitColumns}
            />
          </section>
        )}

        <div className={overflowUnitChart ? 'col-span-12 grid min-h-0 grid-cols-2 gap-3' : 'col-span-5 flex min-h-0 flex-col gap-2.5'}>
          <section className="rounded-lg border border-slate-300 bg-white p-3">
            <h3 className="text-xs font-bold uppercase tracking-wide text-[#002060]">
              Analisis NPK Maksimal (120)
            </h3>
            <p className="text-[9.5px] text-slate-500">
              Top 5 &amp; Lowest 5 unit berdasarkan % pegawai NPK 120 (nilai 0% diabaikan)
            </p>
            <div className="mt-2 grid grid-cols-2 gap-2.5">
              <NpkRankingList
                title="Top 5 Unit"
                units={summary.npk_maksimal_top5}
                tone="top"
              />
              <NpkRankingList
                title="Lowest 5 Unit (>0%)"
                units={summary.npk_maksimal_lowest5}
                tone="lowest"
              />
            </div>
          </section>

          <section className="flex min-h-0 flex-1 flex-col rounded-lg border border-slate-300 bg-white p-3">
            <h3 className="text-xs font-bold uppercase tracking-wide text-[#002060]">
              Distribusi per Jenjang Eselon
            </h3>
            <div className="mt-2 overflow-hidden rounded-md border border-slate-200">
              <table className="w-full text-left text-[10px]">
                <thead className="bg-[#002060] text-[9px] uppercase tracking-wider text-white">
                  <tr>
                    <th className="px-2.5 py-1.5 font-semibold">Eselon</th>
                    <th className="px-2 py-1.5 text-right font-semibold">Pegawai</th>
                    <th className="px-2 py-1.5 text-right font-semibold">Rata2 NKP Akhir</th>
                    <th className="px-2.5 py-1.5 text-right font-semibold">% S. Istimewa</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {summary.eselon_summary.map((row) => (
                    <tr key={row.eselon} className="even:bg-slate-50/70">
                      <td className="px-2.5 py-1 font-semibold text-slate-800">{row.eselon}</td>
                      <td className="px-2 py-1 text-right font-mono tabular-nums text-slate-700">
                        {formatReportNumber(row.employee_count)}
                      </td>
                      <td className="px-2 py-1 text-right font-mono tabular-nums text-slate-800">
                        {formatReportNumber(row.average_nkp_akhir)}
                      </td>
                      <td className="px-2.5 py-1 text-right font-mono font-bold tabular-nums text-emerald-700">
                        {formatReportPercent(row.sangat_istimewa_percentage)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </div>
      </div>
    </ReportSlideFrame>
  );
}
