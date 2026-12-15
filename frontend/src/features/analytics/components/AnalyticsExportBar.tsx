import { Spinner } from '../../../components/Spinner';
import { ActionTooltip } from './ActionTooltip';

interface AnalyticsExportBarProps {
  isBusy: boolean;
  activeFilterCount: number;
  activeAutoCleanMode: string | null;
  canDownloadProfiles: boolean;
  sitasiEsiiiTemplate: 'standard' | 'three-row';
  onChangeSitasiEsiiiTemplate: (variant: 'standard' | 'three-row') => void;
  isGeneratingBahanBaperjakat: boolean;
  isStagingPowerPoint: boolean;
  isCombiningPowerPoints: boolean;
  bahanBaperjakatError: string | null;
  onReset: () => void;
  onResetFilters: () => void;
  onDownloadCsv: () => void;
  onDownloadExcel: () => void;
  onGenerateBahanBaperjakat: () => void;
  onDownloadPowerPoint: () => void;
  onStagePowerPoint: () => void;
}

export function AnalyticsExportBar({
  isBusy,
  activeFilterCount,
  activeAutoCleanMode,
  canDownloadProfiles,
  sitasiEsiiiTemplate,
  onChangeSitasiEsiiiTemplate,
  isGeneratingBahanBaperjakat,
  isStagingPowerPoint,
  isCombiningPowerPoints,
  bahanBaperjakatError,
  onReset,
  onResetFilters,
  onDownloadCsv,
  onDownloadExcel,
  onGenerateBahanBaperjakat,
  onDownloadPowerPoint,
  onStagePowerPoint,
}: AnalyticsExportBarProps) {
  return (
    <div className="ana-bar flex shrink-0 flex-wrap items-center gap-2.5 border-t border-slate-800 bg-slate-900/95 px-4 py-3 backdrop-blur-xs">
      <button
        type="button"
        onClick={onReset}
        disabled={isBusy}
        className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-950/70 px-3 py-2 text-xs font-semibold text-slate-300 transition hover:border-rose-500/40 hover:bg-rose-500/10 hover:text-rose-200 disabled:opacity-50"
      >
        <svg className="size-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
        </svg>
        <span>Reset</span>
      </button>

      {activeFilterCount > 0 && (
        <button
          type="button"
          onClick={onResetFilters}
          className="inline-flex items-center gap-1.5 rounded-xl border border-amber-500/35 bg-amber-500/10 px-2.5 py-1.5 text-xs font-medium text-amber-200 transition hover:bg-amber-500/20"
        >
          <span>{activeFilterCount} filter aktif</span>
          <span aria-hidden="true">×</span>
        </button>
      )}

      <div className="flex-1" />

      {isBusy && <Spinner size="sm" label="Applying…" />}

      <div className="flex items-center gap-2">
        <ActionTooltip label="Download filtered data as CSV">
          <button
            type="button"
            aria-label="Download filtered data as CSV"
            onClick={onDownloadCsv}
            disabled={isBusy}
            className="btn-secondary !rounded-xl !px-3 !py-2 text-xs font-semibold"
          >
            <svg className="size-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
            </svg>
            <span>CSV</span>
          </button>
        </ActionTooltip>

        <ActionTooltip label="Download filtered data as Excel">
          <button
            type="button"
            aria-label="Download filtered data as Excel"
            onClick={onDownloadExcel}
            disabled={isBusy}
            className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-500/35 bg-emerald-500/15 px-3 py-2 text-xs font-semibold text-emerald-200 transition hover:bg-emerald-500/25 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <svg className="size-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
            </svg>
            <span>Excel</span>
          </button>
        </ActionTooltip>
      </div>

      {canDownloadProfiles && (
        <div className="flex flex-wrap items-center gap-2 border-l border-slate-800 pl-2.5">
          {activeAutoCleanMode === 'Sitasi Es.III' && (
            <ActionTooltip label="Gabungkan template 4 orang kategori Mutasi dan template 3 orang kategori Promosi">
              <button
                type="button"
                aria-label="Generate Bahan Baperjakat"
                onClick={onGenerateBahanBaperjakat}
                disabled={isBusy || isGeneratingBahanBaperjakat || isStagingPowerPoint || isCombiningPowerPoints}
                className="inline-flex items-center gap-1.5 rounded-xl bg-sky-500 px-3 py-2 text-xs font-semibold text-white shadow-xs transition hover:bg-sky-400 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {isGeneratingBahanBaperjakat ? (
                  <Spinner size="sm" label="Membuat…" />
                ) : (
                  <svg className="size-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M7 3.75h7l4.25 4.5v12A.75.75 0 0117.5 21h-10a.75.75 0 01-.75-.75v-16A.75.75 0 017.5 3.5h6.25M14 3.75v4.5h4.25M9 12h6m-6 3.5h6" />
                  </svg>
                )}
                <span>{isGeneratingBahanBaperjakat ? 'Wait' : 'Generate Bahan Baperjakat'}</span>
              </button>
            </ActionTooltip>
          )}

          {activeAutoCleanMode === 'Sitasi Es.III' && (
            <label className="flex items-center gap-1.5 text-xs text-slate-400">
              <span className="hidden sm:inline">Template</span>
              <select
                aria-label="Sitasi Es.III PowerPoint template"
                value={sitasiEsiiiTemplate}
                onChange={(event) => onChangeSitasiEsiiiTemplate(
                  event.target.value === 'three-row' ? 'three-row' : 'standard',
                )}
                disabled={isBusy}
                className="input py-1.5 text-xs"
              >
                <option value="standard">4-row · 4 people</option>
                <option value="three-row">3-row · 3 people</option>
              </select>
            </label>
          )}

          <ActionTooltip label="Download profile PowerPoint">
            <button
              type="button"
              aria-label="Download profile PowerPoint"
              onClick={onDownloadPowerPoint}
              disabled={isBusy}
              className="btn-secondary !rounded-xl !px-3 !py-2 text-xs font-semibold"
            >
              <svg className="size-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 3h8l5 5v13H7a2 2 0 01-2-2V5a2 2 0 012-2zm8 0v5h5M9 13h6m-6 4h6" />
              </svg>
              <span>PPTX</span>
            </button>
          </ActionTooltip>

          <ActionTooltip label={isStagingPowerPoint ? 'Generating filtered slides' : 'Add filtered slides to staging'}>
            <button
              type="button"
              aria-label={isStagingPowerPoint ? 'Generating filtered slides' : 'Add filtered slides to staging'}
              onClick={onStagePowerPoint}
              disabled={isBusy || isStagingPowerPoint || isCombiningPowerPoints || isGeneratingBahanBaperjakat}
              className="inline-flex items-center gap-1.5 rounded-xl border border-brand-500/40 bg-brand-500/15 px-3 py-2 text-xs font-semibold text-brand-200 transition hover:bg-brand-500/25 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <svg className="size-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 5H5a2 2 0 00-2 2v12a2 2 0 002 2h12a2 2 0 002-2v-3M8 5a2 2 0 012-2h3l5 5v1M8 5v3a2 2 0 002 2h3M21 3v6m-3-3h6" />
              </svg>
              <span>{isStagingPowerPoint ? 'Wait' : 'Stage'}</span>
            </button>
          </ActionTooltip>
        </div>
      )}

      {bahanBaperjakatError && (
        <p role="alert" className="basis-full rounded-lg border border-rose-500/30 bg-rose-500/10 px-3 py-1.5 text-xs text-rose-300">
          Bahan Baperjakat gagal dibuat: {bahanBaperjakatError}
        </p>
      )}
    </div>
  );
}
