import type { PerformanceReportSummaryResponse } from '../../api/performanceTypes';
import { ReportSlideFrame } from './ReportSlideFrame';
import { ReportUnitSangatIstimewaChart } from './ReportUnitSangatIstimewaChart';

export function ReportSlideOverflowUnits({
  summary,
  slideNumber,
}: {
  summary: PerformanceReportSummaryResponse;
  slideNumber: number;
}) {
  return (
    <ReportSlideFrame
      quarter={summary.quarter}
      year={summary.year}
      unitLabel={summary.unit_label}
      eselonLabel={summary.eselon_label}
      generatedBy={summary.generated_by}
      generatedAt={summary.generated_at}
      slideNumber={slideNumber}
      showFilterPills={false}
    >
      <section className="flex min-h-0 flex-1 flex-col rounded-lg border border-slate-300 bg-white p-3.5">
        <h3 className="mb-1.5 text-xs font-bold uppercase tracking-wide text-[#002060]">
          Dampak Koreksi pada &ldquo;Sangat Istimewa&rdquo; per Unit Eselon II ({summary.unit_sangat_istimewa.length} Unit)
        </h3>
        <ReportUnitSangatIstimewaChart
          items={summary.unit_sangat_istimewa}
          columns={2}
        />
      </section>
    </ReportSlideFrame>
  );
}

export function ReportSlideCustomUnitsAppendix({
  summary,
  slideNumber,
}: {
  summary: PerformanceReportSummaryResponse;
  slideNumber: number;
}) {
  const units = summary.unit_eselon_ii_filter;
  const gridColsClass = units.length > 20
    ? 'grid-cols-3'
    : units.length > 10
      ? 'grid-cols-2'
      : 'grid-cols-1';

  return (
    <ReportSlideFrame
      quarter={summary.quarter}
      year={summary.year}
      unitLabel={summary.unit_label}
      eselonLabel={summary.eselon_label}
      generatedBy={summary.generated_by}
      generatedAt={summary.generated_at}
      slideNumber={slideNumber}
      showFilterPills={false}
    >
      <section className="flex min-h-0 flex-1 flex-col rounded-lg border border-slate-300 bg-white p-4">
        <h3 className="text-xs font-bold uppercase tracking-wide text-[#002060]">
          Daftar Unit Eselon II Terpilih ({units.length} Unit)
        </h3>
        <p className="mt-0.5 text-[10px] text-slate-500">
          Lampiran cakupan unit kerja aktif untuk laporan dengan label &ldquo;Custom&rdquo;.
        </p>

        <ol className={`mt-3 grid gap-x-6 gap-y-1.5 text-[11px] text-slate-800 ${gridColsClass}`}>
          {units.map((unitName, idx) => (
            <li key={unitName} className="flex items-start gap-2">
              <span className="w-5 shrink-0 font-mono font-bold text-[#0070C0]">
                {idx + 1}.
              </span>
              <span className="leading-snug">{unitName}</span>
            </li>
          ))}
        </ol>
      </section>
    </ReportSlideFrame>
  );
}
