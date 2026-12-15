import { Spinner } from '../../../../components/Spinner';
import { OverviewComparisonDetail } from '../../../../components/performance/PerformanceComparisons';
import { PerformanceStaleOverlay } from '../../../../components/performance/PerformanceDataStatus';
import {
  Histogram,
  StatusDistribution,
  UnitSangatIstimewaBarChart,
} from '../../../../components/performance/PerformanceVisuals';
import type {
  PerformanceDashboardResponse,
  PerformanceInsight,
} from '../../api/performanceTypes';
import { formatCount, numberFormatter } from '../../utils/performanceFormatters';
import { OverviewMultiSelect } from '../OverviewMultiSelect';
import { MobileOverviewFilterSheet } from '../mobile/MobileOverviewFilterSheet';
import { OverviewInsightCard } from './OverviewInsightCard';
import { OverviewKpiCards } from './OverviewKpiCards';

interface OverviewTabProps {
  isMobile: boolean;
  analysis: PerformanceDashboardResponse | null;
  isLoading: boolean;
  isDashboardRefreshing: boolean;
  error: string | null;
  isCompareMode: boolean;
  selectedUnit: string[];
  selectedEselonIII: string[];
  selectedEselonIV: string[];
  selectedEselon: string[];
  insight: PerformanceInsight | null;
  insightDraft: string;
  insightLoading: boolean;
  insightBusy: boolean;
  insightError: string | null;
  insightNotice: string | null;
  canEditPerformance: boolean;
  onToggleCompareMode: () => void;
  onOpenReport: () => void;
  onOpenNpkMaksimalRanking: () => void;
  onChangeSelectedUnit: (values: string[]) => void;
  onChangeSelectedEselonIII: (values: string[]) => void;
  onChangeSelectedEselonIV: (values: string[]) => void;
  onChangeSelectedEselon: (values: string[]) => void;
  onChangeInsightDraft: (value: string) => void;
  onSaveInsight: () => void;
}

export function OverviewTab({
  isMobile,
  analysis,
  isLoading,
  isDashboardRefreshing,
  error,
  isCompareMode,
  selectedUnit,
  selectedEselonIII,
  selectedEselonIV,
  selectedEselon,
  insight,
  insightDraft,
  insightLoading,
  insightBusy,
  insightError,
  insightNotice,
  canEditPerformance,
  onToggleCompareMode,
  onOpenReport,
  onOpenNpkMaksimalRanking,
  onChangeSelectedUnit,
  onChangeSelectedEselonIII,
  onChangeSelectedEselonIV,
  onChangeSelectedEselon,
  onChangeInsightDraft,
  onSaveInsight,
}: OverviewTabProps) {
  return (
    <section
      id="performance-panel-overview"
      role="tabpanel"
      aria-labelledby="performance-tab-overview"
      className="perf-panel relative rounded-2xl border border-slate-800 bg-slate-900/75 p-5 sm:p-6"
      aria-busy={isLoading || isDashboardRefreshing}
    >
      {isDashboardRefreshing && analysis && (
        <PerformanceStaleOverlay label="Menghitung ulang data…" />
      )}
      <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-800 pb-5">
        <div>
          <div className="flex flex-wrap items-center gap-3">
            <h2 className="text-lg font-bold">Overview Analisis Kinerja</h2>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={onOpenReport}
                disabled={!analysis?.dataset}
                aria-label="Cetak Laporan"
                className="inline-flex items-center gap-2 rounded-xl border border-sky-500/40 bg-sky-500/15 px-3.5 py-1.5 text-xs font-semibold text-sky-200 transition hover:bg-sky-500/25 hover:text-sky-100 disabled:cursor-not-allowed disabled:opacity-50"
              >
                <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className="size-4">
                  <path d="M7 8V3h10v5M7 17H5a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2" />
                  <path d="M7 14h10v7H7zM17 11h.01" />
                </svg>
                <span>Cetak Laporan</span>
              </button>
              <button
                type="button"
                aria-pressed={isCompareMode}
                aria-label="Bandingkan periode terpilih dengan periode sebelumnya"
                onClick={onToggleCompareMode}
                disabled={!analysis?.dataset}
                className={`inline-flex items-center gap-2 rounded-xl border px-3.5 py-1.5 text-xs font-semibold transition disabled:cursor-not-allowed disabled:opacity-50 ${
                  isCompareMode
                    ? 'border-sky-400 bg-sky-500/20 text-sky-200 ring-1 ring-sky-400/40'
                    : 'border-slate-700 bg-slate-800/80 text-slate-300 hover:bg-slate-800 hover:text-white'
                }`}
              >
                <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className="size-4">
                  <path d="M12 3v18m-8 0h16M4 7h16M5 7l-3 8h6L5 7Zm14 0-3 8h6l-3-8Z" />
                  <path d="M4 15c.8 1 1.8 1.5 3 1.5S9.2 16 10 15m4 0c.8 1 1.8 1.5 3 1.5s2.2-.5 3-1.5" />
                </svg>
                <span>Compare QoQ</span>
              </button>
            </div>
          </div>
          <p className="mt-1 text-xs text-slate-400">
            {analysis?.dataset
              ? `Periode ${analysis.dataset.period} · ${numberFormatter.format(analysis.total_employees)} pegawai aktif`
              : 'Belum ada dataset kinerja yang diunggah.'}
          </p>
        </div>

        {analysis?.dataset && (
          isMobile ? (
            <MobileOverviewFilterSheet
              unitEselonIIOptions={analysis.unit_eselon_ii_options}
              unitEselonIIIOptions={analysis.unit_eselon_iii_options}
              unitEselonIVOptions={analysis.unit_eselon_iv_options}
              eselonOptions={analysis.eselon_options}
              selectedUnit={selectedUnit}
              selectedEselonIII={selectedEselonIII}
              selectedEselonIV={selectedEselonIV}
              selectedEselon={selectedEselon}
              onChangeUnit={onChangeSelectedUnit}
              onChangeEselonIII={onChangeSelectedEselonIII}
              onChangeEselonIV={onChangeSelectedEselonIV}
              onChangeEselon={onChangeSelectedEselon}
            />
          ) : (
            <div className="grid gap-3 sm:grid-cols-2 2xl:grid-cols-4">
              <OverviewMultiSelect label="Unit Eselon II" options={analysis.unit_eselon_ii_options} selected={selectedUnit} onChange={onChangeSelectedUnit} />
              <OverviewMultiSelect label="Unit Eselon III" options={analysis.unit_eselon_iii_options} selected={selectedEselonIII} onChange={onChangeSelectedEselonIII} />
              <OverviewMultiSelect label="Unit Eselon IV" options={analysis.unit_eselon_iv_options} selected={selectedEselonIV} onChange={onChangeSelectedEselonIV} />
              <OverviewMultiSelect label="Eselon" options={analysis.eselon_options} selected={selectedEselon} onChange={onChangeSelectedEselon} />
            </div>
          )
        )}
      </div>

      {error && <p role="alert" className="mt-4 break-words text-sm text-rose-300">{error}</p>}
      {isCompareMode && analysis?.dataset && !analysis.previous_period && (
        <p role="status" className="perf-subpanel mt-4 rounded-xl border border-slate-700 bg-slate-950/50 p-3 text-xs text-slate-400">
          Data untuk triwulan sebelumnya tidak tersedia. Nilai periode terpilih tetap ditampilkan.
        </p>
      )}

      {isLoading && !analysis ? (
        <div className="flex justify-center p-12"><Spinner label="Memuat analisis…" /></div>
      ) : !analysis?.dataset ? (
        <p className="perf-subpanel mt-6 rounded-xl border border-slate-700 bg-slate-950/50 p-6 text-center text-sm text-slate-400">
          Super Admin perlu mengunggah dataset lengkap untuk memulai analisis.
        </p>
      ) : (
        <>
          <OverviewKpiCards
            analysis={analysis}
            isCompareMode={isCompareMode}
            isDashboardRefreshing={isDashboardRefreshing}
            onOpenNpkMaksimalRanking={onOpenNpkMaksimalRanking}
          />

          <div className="mt-6 grid gap-5 xl:grid-cols-2">
            <div className="perf-subcard min-w-0 rounded-2xl border border-slate-700/80 bg-slate-950/45 p-5">
              <div className="mb-3 flex items-center justify-between gap-2">
                <h3 className="text-sm font-bold">Distribusi NPK</h3>
                <span className="rounded-md border border-slate-700 bg-slate-900 px-2 py-0.5 font-mono text-[11px] text-slate-400">Histogram 80–120</span>
              </div>
              <Histogram
                bins={analysis.overview.histogram}
                previousBins={isCompareMode ? analysis.overview_previous?.histogram : undefined}
                currentPeriod={analysis.dataset.period}
                previousPeriod={analysis.previous_period}
              />
            </div>

            <div className="perf-subcard rounded-2xl border border-slate-700/80 bg-slate-950/45 p-5">
              <div className="mb-4 flex items-center justify-between gap-2">
                <h3 className="text-sm font-bold">Distribusi Status NKP Akhir</h3>
                <span className="rounded-md border border-slate-700 bg-slate-900 px-2 py-0.5 font-mono text-[11px] text-slate-400">Predikat Kinerja</span>
              </div>
              <StatusDistribution
                counts={analysis.overview.status_counts}
                total={analysis.overview.employee_count}
                previousCounts={isCompareMode ? analysis.overview_previous?.status_counts : undefined}
                previousTotal={isCompareMode ? analysis.overview_previous?.employee_count : undefined}
                currentPeriod={analysis.dataset.period}
                previousPeriod={analysis.previous_period ?? undefined}
              />
            </div>
          </div>

          <div className="perf-subcard mt-6 rounded-2xl border border-slate-700/80 bg-slate-950/45 p-5">
            <h3 className="text-sm font-bold">Hukdis dan Dampak Pengurangan</h3>
            <dl className="mt-3.5 grid gap-4 text-sm sm:grid-cols-3">
              {[
                { label: 'Hukuman Disiplin', value: analysis.overview.hukdis_count, key: 'hukdis_count', color: 'text-rose-300' },
                { label: 'Dampak Pelanggaran Disiplin', value: analysis.overview.dampak_pelanggaran_count, key: 'dampak_pelanggaran_count', color: 'text-amber-300' },
                { label: 'Dampak Perilaku', value: analysis.overview.dampak_perilaku_count, key: 'dampak_perilaku_count', color: 'text-amber-300' },
              ].map((item) => (
                <div key={item.key} className="perf-subpanel rounded-xl border border-slate-800 bg-slate-900/60 p-3.5">
                  <dt className="text-xs font-medium text-slate-400">{item.label}</dt>
                  <dd className={`mt-1 font-mono text-xl font-bold tabular-nums ${item.color}`}>
                    {numberFormatter.format(item.value)}
                  </dd>
                  {isCompareMode && analysis.previous_period && (
                    <OverviewComparisonDetail
                      comparison={analysis.overview_comparison[item.key]}
                      previousPeriod={analysis.previous_period}
                      formatValue={formatCount}
                    />
                  )}
                </div>
              ))}
            </dl>
          </div>

          <div className="perf-subcard mt-6 rounded-2xl border border-slate-700/80 bg-slate-950/45 p-5">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-sm font-bold">Persentase NKP Akhir Sangat Istimewa per Unit Eselon II</h3>
                <p className="mt-0.5 text-xs text-slate-400">Diurutkan dari persentase pegawai berpredikat Sangat Istimewa tertinggi hingga terendah.</p>
              </div>
              <span className="rounded-md border border-slate-700 bg-slate-900 px-2 py-0.5 font-mono text-[11px] text-slate-400">% Sangat Istimewa</span>
            </div>
            <UnitSangatIstimewaBarChart
              items={analysis.overview_unit_sangat_istimewa ?? []}
              isCompareMode={isCompareMode}
              currentPeriod={analysis.dataset.period}
              previousPeriod={analysis.previous_period}
            />
          </div>

          <OverviewInsightCard
            insight={insight}
            insightDraft={insightDraft}
            insightLoading={insightLoading}
            insightBusy={insightBusy}
            insightError={insightError}
            insightNotice={insightNotice}
            canEdit={canEditPerformance}
            onChangeDraft={onChangeInsightDraft}
            onSave={onSaveInsight}
          />
        </>
      )}
    </section>
  );
}
