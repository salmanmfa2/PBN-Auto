import type { useDataset } from '../../../hooks/useDataset';
import { ColumnManager } from '../../../features/cleaning/ColumnManager';
import { DuplicateRemover } from '../../../features/cleaning/DuplicateRemover';
import { StoredRuns } from '../../../features/upload/StoredRuns';
import { UploadZone } from '../../../features/upload/UploadZone';
import { AnalyticsCleanTools } from './AnalyticsCleanTools';
import { AnalyticsDatasetInfoCard } from './AnalyticsDatasetInfoCard';

interface AnalyticsSidebarProps {
  dataset: ReturnType<typeof useDataset>;
  canEditAnalytics: boolean;
  hasData: boolean;
  isBusy: boolean;
  isMobileSidebarOpen: boolean;
  sidebarWidth: number;
  showUploadInWorkspace: boolean;
  onToggleUploadInWorkspace: () => void;
  onCloseUploadInWorkspace: () => void;
  onOpenGuide: (guide: 'pbn' | 'sitasi') => void;
  autoCleanMode: string;
  onChangeAutoCleanMode: (mode: string) => void;
  isApplicableCleanMode: boolean;
}

export function AnalyticsSidebar({
  dataset,
  canEditAnalytics,
  hasData,
  isBusy,
  isMobileSidebarOpen,
  sidebarWidth,
  showUploadInWorkspace,
  onToggleUploadInWorkspace,
  onCloseUploadInWorkspace,
  onOpenGuide,
  autoCleanMode,
  onChangeAutoCleanMode,
  isApplicableCleanMode,
}: AnalyticsSidebarProps) {
  const {
    status,
    preview,
    uploadProgress,
    dupStats,
    upload,
    saveRunName,
    restoreRun,
    deleteRun,
    refreshStoredRuns,
    applyRemoveColumns,
    applyRenameColumns,
    applyRemoveDuplicates,
    deleteRows,
    useFirstRowAsHeader,
    applyAutoClean,
    selectSheet,
    runName,
    setRunName,
    activeAutoCleanMode,
    storedRuns,
    isLoadingHistory,
    historyError,
    cleaningRecommendation,
    recommendationStatus,
    recommendationError,
  } = dataset;

  return (
    <aside
      className={`ana-sidebar shrink-0 flex-col border-b border-slate-800 bg-slate-900/85 lg:border-b-0 lg:border-r lg:overflow-y-auto ${
        isMobileSidebarOpen ? 'flex' : 'hidden lg:flex'
      }`}
      style={{ flexBasis: sidebarWidth, width: sidebarWidth, maxWidth: '100%' }}
    >
      <div className="flex flex-col gap-3.5 p-4">
        {!hasData ? (
          <section className="ana-panel rounded-2xl border border-slate-800 bg-slate-950/60 p-4">
            <div className="mb-3 flex items-center justify-between">
              <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                1. Upload Dataset
              </p>
              <span className="rounded-md bg-slate-800 px-2 py-0.5 font-mono text-[10px] text-slate-400">
                CSV / XLSX
              </span>
            </div>
            <UploadZone
              onFile={upload}
              isUploading={status === 'uploading'}
              progress={uploadProgress}
              disabled={!canEditAnalytics}
            />
            <div className="mt-3 grid grid-cols-2 gap-2 md:hidden">
              <button
                type="button"
                onClick={() => onOpenGuide('pbn')}
                className="rounded-xl border border-slate-800 bg-slate-900/90 px-2.5 py-2 text-left text-[11px] font-medium text-brand-300 hover:bg-slate-800"
              >
                Panduan PBN Open →
              </button>
              <button
                type="button"
                onClick={() => onOpenGuide('sitasi')}
                className="rounded-xl border border-slate-800 bg-slate-900/90 px-2.5 py-2 text-left text-[11px] font-medium text-sky-300 hover:bg-slate-800"
              >
                Panduan SITASI →
              </button>
            </div>
          </section>
        ) : (
          <section className="ana-panel rounded-2xl border border-slate-800 bg-slate-950/60 p-3.5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                Sumber File
              </span>
              <button
                type="button"
                onClick={onToggleUploadInWorkspace}
                className="rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1 text-[11px] font-semibold text-brand-300 transition hover:bg-slate-800"
              >
                {showUploadInWorkspace ? 'Tutup Upload' : 'Unggah File Baru'}
              </button>
            </div>
            {showUploadInWorkspace && (
              <div className="mt-3 border-t border-slate-800 pt-3">
                <UploadZone
                  onFile={(file) => {
                    onCloseUploadInWorkspace();
                    upload(file);
                  }}
                  isUploading={status === 'uploading'}
                  progress={uploadProgress}
                  disabled={!canEditAnalytics}
                />
              </div>
            )}
          </section>
        )}

        {!hasData && (
          <StoredRuns
            runs={storedRuns}
            isLoading={isLoadingHistory}
            error={historyError}
            onRestore={restoreRun}
            onDelete={deleteRun}
            onRefresh={() => void refreshStoredRuns()}
            canEdit={canEditAnalytics}
          />
        )}

        {hasData && preview && (
          <>
            <AnalyticsDatasetInfoCard
              preview={preview}
              runName={runName}
              canEditAnalytics={canEditAnalytics}
              isBusy={isBusy}
              onChangeRunName={setRunName}
              onSaveRunName={() => void saveRunName()}
              onSelectSheet={selectSheet}
            />

            <AnalyticsCleanTools
              canEditAnalytics={canEditAnalytics}
              isBusy={isBusy}
              activeAutoCleanMode={activeAutoCleanMode}
              autoCleanMode={autoCleanMode}
              onChangeAutoCleanMode={onChangeAutoCleanMode}
              isApplicableCleanMode={isApplicableCleanMode}
              onApplyAutoClean={applyAutoClean}
              recommendationStatus={recommendationStatus}
              recommendationError={recommendationError}
              cleaningRecommendation={cleaningRecommendation}
              onDeleteRows={deleteRows}
              onUseFirstRowAsHeader={useFirstRowAsHeader}
            />

            <section className="ana-panel rounded-2xl border border-slate-800 bg-slate-950/60 p-4">
              <ColumnManager
                columns={preview.columns}
                onApplyRemove={applyRemoveColumns}
                onApplyRename={applyRenameColumns}
                isLoading={isBusy}
                disabled={!canEditAnalytics}
              />
            </section>

            <section className="ana-panel rounded-2xl border border-slate-800 bg-slate-950/60 p-4">
              <DuplicateRemover
                columns={preview.columns}
                onApply={applyRemoveDuplicates}
                isLoading={isBusy}
                stats={dupStats}
                disabled={!canEditAnalytics}
              />
            </section>
          </>
        )}
      </div>
    </aside>
  );
}
