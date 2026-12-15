import { useNavigate } from 'react-router-dom';
import { ErrorBanner } from '../../components/ErrorBanner';
import { Spinner } from '../../components/Spinner';
import { DesktopOptimalWarning } from '../../components/mobile/DesktopOptimalWarning';
import { useMenuAccess } from '../../contexts/MenuAccessContext';
import { DataTable } from '../../features/cleaning/DataTable';
import { useViewport } from '../../hooks/useViewport';
import { AnalyticsEmptyState } from './components/AnalyticsEmptyState';
import { AnalyticsExportBar } from './components/AnalyticsExportBar';
import { AnalyticsGuideModal } from './components/AnalyticsGuideModal';
import { AnalyticsHeader } from './components/AnalyticsHeader';
import { AnalyticsSidebar } from './components/AnalyticsSidebar';
import { AnalyticsStagingDrawer } from './components/AnalyticsStagingDrawer';
import { SIDEBAR_DEFAULT_WIDTH, SIDEBAR_MIN_WIDTH } from './constants';
import { useAnalyticsWorkspace } from './hooks/useAnalyticsWorkspace';

export function AnalyticsWorkspace() {
  const navigate = useNavigate();
  const { isMobile } = useViewport();
  const { canEdit } = useMenuAccess();
  const canEditAnalytics = canEdit('analytics');
  const ws = useAnalyticsWorkspace(isMobile);
  const { status, preview, error, clearError, reset, activeAutoCleanMode } = ws.dataset;

  return (
    <div className="analytics-page flex min-h-screen flex-col overflow-x-hidden bg-surface-950 text-slate-100 lg:h-screen lg:overflow-hidden">
      {isMobile && !ws.warningDismissed && (
        <DesktopOptimalWarning
          moduleName="PBN Analytics"
          onContinue={() => ws.setWarningDismissed(true)}
          onGoHome={() => navigate('/')}
        />
      )}

      <AnalyticsHeader
        hasData={ws.hasData}
        preview={preview}
        activeAutoCleanMode={activeAutoCleanMode}
        copiedDatasetId={ws.copiedDatasetId}
        isBusy={ws.isBusy}
        isMobileSidebarOpen={ws.isMobileSidebarOpen}
        onNavigateHome={() => navigate('/')}
        onToggleMobileSidebar={() => ws.setIsMobileSidebarOpen((open) => !open)}
        onOpenGuide={ws.setActiveGuide}
        onCopyDatasetId={ws.handleCopyDatasetId}
      />

      <div className="flex min-h-0 flex-1 flex-col overflow-hidden lg:flex-row">
        <AnalyticsSidebar
          dataset={ws.dataset}
          canEditAnalytics={canEditAnalytics}
          hasData={ws.hasData}
          isBusy={ws.isBusy}
          isMobileSidebarOpen={ws.isMobileSidebarOpen}
          sidebarWidth={ws.sidebarWidth}
          showUploadInWorkspace={ws.showUploadInWorkspace}
          onToggleUploadInWorkspace={() => ws.setShowUploadInWorkspace((open) => !open)}
          onCloseUploadInWorkspace={() => ws.setShowUploadInWorkspace(false)}
          onOpenGuide={ws.setActiveGuide}
          autoCleanMode={ws.autoCleanMode}
          onChangeAutoCleanMode={ws.setAutoCleanMode}
          isApplicableCleanMode={ws.isApplicableCleanMode}
        />

        <div
          role="separator"
          aria-label="Resize analytics sidebar"
          aria-orientation="vertical"
          aria-valuemin={SIDEBAR_MIN_WIDTH}
          aria-valuemax={ws.maxSidebarWidth}
          aria-valuenow={ws.sidebarWidth}
          tabIndex={0}
          title="Tarik untuk mengubah lebar panel; klik ganda untuk reset"
          onDoubleClick={() => ws.setSidebarWidth(SIDEBAR_DEFAULT_WIDTH)}
          onPointerDown={(event) => {
            event.preventDefault();
            event.currentTarget.setPointerCapture(event.pointerId);
          }}
          onPointerMove={(event) => {
            if (event.currentTarget.hasPointerCapture(event.pointerId)) {
              ws.resizeSidebar(event.clientX);
            }
          }}
          onPointerUp={(event) => event.currentTarget.releasePointerCapture(event.pointerId)}
          onKeyDown={(event) => {
            if (event.key === 'ArrowLeft') {
              event.preventDefault();
              ws.resizeSidebar(ws.sidebarWidth - 16);
            } else if (event.key === 'ArrowRight') {
              event.preventDefault();
              ws.resizeSidebar(ws.sidebarWidth + 16);
            }
          }}
          className="ana-resizer group relative hidden w-1.5 shrink-0 cursor-col-resize bg-slate-800 transition-colors hover:bg-brand-500 focus-visible:bg-brand-500 focus-visible:outline-none lg:block"
          style={{ touchAction: 'none' }}
        >
          <span className="pointer-events-none absolute left-1/2 top-1/2 h-8 w-1 -translate-x-1/2 -translate-y-1/2 rounded-full bg-slate-500/70 transition-colors group-hover:bg-white" />
        </div>

        <main className="relative isolate flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(ellipse_75%_40%_at_50%_0%,rgba(14,165,233,0.08),transparent)]"
          />

          {error && (
            <div className="px-4 pt-4 sm:px-6">
              <ErrorBanner message={error} onDismiss={clearError} />
            </div>
          )}

          {preview?.cleaning_warnings && preview.cleaning_warnings.length > 0 && (
            <div className="px-4 pt-4 sm:px-6">
              <div role="status" className="rounded-xl border border-amber-500/35 bg-amber-500/10 px-4 py-3 text-sm text-amber-200">
                <p className="font-semibold">Some date values could not be parsed and were preserved.</p>
                <ul className="mt-1 list-inside list-disc text-xs text-amber-100/85">
                  {preview.cleaning_warnings.map((warning) => <li key={warning}>{warning}</li>)}
                </ul>
              </div>
            </div>
          )}

          {!ws.hasData && status !== 'uploading' && (
            <AnalyticsEmptyState onOpenGuide={ws.setActiveGuide} />
          )}

          {!ws.hasData && status === 'uploading' && (
            <div className="flex flex-1 items-center justify-center p-8">
              <Spinner label="Parsing your file…" />
            </div>
          )}

          {ws.hasData && preview && (
            <div className="min-h-0 flex-1 overflow-hidden p-4 pb-0">
              <DataTable
                preview={preview}
                filters={ws.tableFilters}
                onFilterChange={ws.handleColumnFilter}
                onClearFilter={ws.handleClearColumnFilter}
                onResetFilters={ws.handleResetFilters}
              />
            </div>
          )}

          {ws.hasData && (
            <AnalyticsExportBar
              isBusy={ws.isBusy}
              activeFilterCount={ws.activeFilterCount}
              activeAutoCleanMode={activeAutoCleanMode}
              canDownloadProfiles={ws.canDownloadProfiles}
              sitasiEsiiiTemplate={ws.sitasiEsiiiTemplate}
              onChangeSitasiEsiiiTemplate={ws.setSitasiEsiiiTemplate}
              isGeneratingBahanBaperjakat={ws.isGeneratingBahanBaperjakat}
              isStagingPowerPoint={ws.isStagingPowerPoint}
              isCombiningPowerPoints={ws.isCombiningPowerPoints}
              bahanBaperjakatError={ws.bahanBaperjakatError}
              onReset={reset}
              onResetFilters={ws.handleResetFilters}
              onDownloadCsv={ws.handleDownloadCsv}
              onDownloadExcel={ws.handleDownloadExcel}
              onGenerateBahanBaperjakat={() => void ws.handleGenerateBahanBaperjakat()}
              onDownloadPowerPoint={ws.handleDownloadPowerPoint}
              onStagePowerPoint={() => void ws.handleStagePowerPoint()}
            />
          )}
        </main>
      </div>

      <AnalyticsStagingDrawer
        stagedPowerPoints={ws.stagedPowerPoints}
        powerPointStagingError={ws.powerPointStagingError}
        isStagingCollapsed={ws.isStagingCollapsed}
        isStagingPowerPoint={ws.isStagingPowerPoint}
        isCombiningPowerPoints={ws.isCombiningPowerPoints}
        onToggleCollapse={() => ws.setIsStagingCollapsed((collapsed) => !collapsed)}
        onClear={() => ws.setStagedPowerPoints([])}
        onMove={ws.moveStagedPowerPoint}
        onRemove={(id) => ws.setStagedPowerPoints((items) => items.filter((item) => item.id !== id))}
        onCombine={() => void ws.handleCombinePowerPoints()}
      />

      <AnalyticsGuideModal
        activeGuide={ws.activeGuide}
        onChangeGuide={ws.setActiveGuide}
        onClose={() => ws.setActiveGuide(null)}
      />
    </div>
  );
}
