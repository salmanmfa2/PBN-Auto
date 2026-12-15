import { useCallback, useEffect, useRef, useState } from 'react';
import { useAuth } from '../../contexts/AuthContext';
import { useMenuAccess } from '../../contexts/MenuAccessContext';
import { useViewport } from '../../hooks/useViewport';
import {
  clearPerformanceCache,
  deletePerformanceCacheEntriesByPrefix,
} from '../../services/performanceCache';
import { PerformanceRefreshBar } from '../../components/performance/PerformanceDataStatus';
import { ColumnResizeHandle } from './components/ColumnResizeHandle';
import { MiningPdfSkepTab } from './components/MiningPdfSkepTab';
import { ModuleLoadTelemetryBar } from './components/ModuleLoadTelemetryBar';
import { MobilePerformanceHeader } from './components/mobile/MobilePerformanceHeader';
import { PerformanceDatasetSidebar } from './components/PerformanceDatasetSidebar';
import { PerformanceHeader } from './components/PerformanceHeader';
import { PerformanceModalsHost } from './components/PerformanceModalsHost';
import { PerformanceTabs } from './components/PerformanceTabs';
import { EmployeesTab } from './components/tabs/EmployeesTab';
import { OverviewTab } from './components/tabs/OverviewTab';
import { UnitsTab } from './components/tabs/UnitsTab';
import { usePerformanceCorrections } from './hooks/usePerformanceCorrections';
import { usePerformanceDashboard } from './hooks/usePerformanceDashboard';
import { usePerformanceDataManagement } from './hooks/usePerformanceDataManagement';
import { usePerformanceRecords } from './hooks/usePerformanceRecords';
import { usePerformanceViewState } from './hooks/usePerformanceViewState';
import { useRecordTableColumns } from './hooks/useRecordTableColumns';
import { useUnitTableColumns } from './hooks/useUnitTableColumns';
import {
  PERFORMANCE_TABS,
  type UnitSortKey,
} from './utils/performanceConstants';
import {
  currentPeriod,
  errorMessage,
  getRelatedPeriodCachePrefixes,
} from './utils/performanceFormatters';

export default function PerformanceAnalysisPage() {
  const { user } = useAuth();
  const { canEdit } = useMenuAccess();
  const { isMobile } = useViewport();
  const isVisitor = user?.auth_level === 5;
  const isSuperAdmin = user?.auth_level === 3 || user?.auth_level === 4;
  const canEditPerformance = canEdit('analisis-kinerja');
  const userCacheKey = user?.user ?? 'guest';

  const view = usePerformanceViewState(userCacheKey);
  const {
    savedRecordView,
    savedRecordColumnWidths,
    savedViewState,
    viewStateOwnerKey,
    setViewStateOwnerKey,
    activeTab,
    setActiveTab,
    setIsRecordsLiteView,
    setPerformanceCacheWarning,
    persistViewState,
  } = view;

  const initialPeriod = currentPeriod();
  const [quarter, setQuarter] = useState(initialPeriod.slice(0, 2));
  const [year, setYear] = useState(initialPeriod.slice(3));
  const handleDatasetPeriodLoaded = useCallback((loadedPeriod: string) => {
    setQuarter(loadedPeriod.slice(0, 2));
    setYear(loadedPeriod.slice(3));
  }, []);

  const cacheResetRef = useRef({
    resetRecordsCacheState: () => {},
    resetCorrectionLogCacheState: () => {},
    bumpPreloadGeneration: (_periods?: string[]) => {},
  });

  const invalidatePerformanceBrowserCache = useCallback(async (period?: string) => {
    cacheResetRef.current.resetRecordsCacheState();
    cacheResetRef.current.resetCorrectionLogCacheState();
    try {
      if (period) {
        const relatedPeriods = getRelatedPeriodCachePrefixes(period);
        cacheResetRef.current.bumpPreloadGeneration(relatedPeriods);
        await Promise.all([
          ...relatedPeriods.map((p) => deletePerformanceCacheEntriesByPrefix(userCacheKey, `dashboard:${p}:`)),
          ...relatedPeriods.map((p) => deletePerformanceCacheEntriesByPrefix(userCacheKey, `records:${p}:`)),
          deletePerformanceCacheEntriesByPrefix(userCacheKey, `correction-logs:${period}:`),
        ]);
      } else {
        cacheResetRef.current.bumpPreloadGeneration();
        await clearPerformanceCache(userCacheKey);
      }
    } catch (cacheError) {
      setPerformanceCacheWarning(
        `Could not clear the performance browser cache: ${errorMessage(cacheError)}`,
      );
    }
  }, [setPerformanceCacheWarning, userCacheKey]);

  const dashboard = usePerformanceDashboard({
    userCacheKey,
    initialSelectedPeriod: savedViewState?.selectedPeriod ?? undefined,
    setPerformanceCacheWarning,
    onDatasetPeriodLoaded: handleDatasetPeriodLoaded,
  });

  const records = usePerformanceRecords({
    isVisitor,
    activeTab,
    selectedPeriod: dashboard.selectedPeriod,
    analysisPeriod: dashboard.analysisPeriod,
    savedViewState,
    completeModuleLoadTask: dashboard.completeModuleLoadTask,
    invalidatePerformanceBrowserCache,
    refreshAnalysis: dashboard.refreshAnalysis,
  });

  const corrections = usePerformanceCorrections({
    userCacheKey,
    analysisPeriod: dashboard.analysisPeriod,
    recordDataPeriod: records.recordData?.period ?? undefined,
    setPerformanceCacheWarning,
    updateVisibleCorrectionRecord: records.updateVisibleCorrectionRecord,
    invalidatePerformanceBrowserCache,
    refreshAnalysis: dashboard.refreshAnalysis,
    refreshRecords: records.refreshRecords,
  });

  const dataMgmt = usePerformanceDataManagement({
    isSuperAdmin,
    quarter,
    year,
    analysis: dashboard.analysis,
    selectedPeriod: dashboard.selectedPeriod,
    analysisPeriod: dashboard.analysisPeriod,
    setSelectedPeriod: dashboard.setSelectedPeriod,
    onResetRecordPage: () => records.setRecordPage(1),
    invalidatePerformanceBrowserCache,
    refreshAnalysis: dashboard.refreshAnalysis,
    refreshRecords: records.refreshRecords,
  });

  cacheResetRef.current = {
    resetRecordsCacheState: records.resetRecordsCacheState,
    resetCorrectionLogCacheState: corrections.resetCorrectionLogCacheState,
    bumpPreloadGeneration: dashboard.bumpPreloadGeneration,
  };

  const unitCols = useUnitTableColumns(view.isUnitLiteView);
  const recordCols = useRecordTableColumns({
    userCacheKey,
    canEditPerformance,
    isRecordsLiteView: view.isRecordsLiteView,
    savedWidths: savedRecordColumnWidths,
    setIsRecordsLiteView,
  });

  const { setSelectedPeriod } = dashboard;
  const { restoreRecordsFromViewState } = records;
  const { resetCorrectionState } = corrections;
  const { syncSavedColumnWidths } = recordCols;

  useEffect(() => {
    if (viewStateOwnerKey === userCacheKey) return;
    const restored = savedRecordView.value;
    setViewStateOwnerKey(userCacheKey);
    setActiveTab(restored?.activeTab ?? 'overview');
    setIsRecordsLiteView(restored?.isRecordsLiteView ?? false);
    setSelectedPeriod(restored?.selectedPeriod ?? undefined);
    setPerformanceCacheWarning(savedRecordView.error);
    syncSavedColumnWidths(savedRecordColumnWidths);
    restoreRecordsFromViewState(restored);
    resetCorrectionState();
  }, [
    resetCorrectionState,
    restoreRecordsFromViewState,
    savedRecordColumnWidths,
    savedRecordView,
    setActiveTab,
    setIsRecordsLiteView,
    setPerformanceCacheWarning,
    setSelectedPeriod,
    setViewStateOwnerKey,
    syncSavedColumnWidths,
    userCacheKey,
    viewStateOwnerKey,
  ]);

  useEffect(() => {
    persistViewState({
      recordPage: records.recordPage,
      recordSearch: records.recordSearch,
      recordFilterDrafts: records.recordFilterDrafts,
      recordFilters: records.recordFilters,
      recordSort: records.recordSort,
      selectedPeriod: dashboard.selectedPeriod,
    });
  }, [
    dashboard.selectedPeriod,
    persistViewState,
    records.recordFilterDrafts,
    records.recordFilters,
    records.recordPage,
    records.recordSearch,
    records.recordSort,
  ]);

  const isPeriodLoading = Boolean(
    dashboard.selectedPeriod
    && (
      (dashboard.isLoading && dashboard.analysis?.dataset?.period !== dashboard.selectedPeriod)
      || (records.isLoadingRecords && records.recordData?.period !== dashboard.selectedPeriod)
    ),
  );
  const isModuleLoadInProgress = dashboard.moduleLoadDurationMs === null;
  const isDataRefreshing = dashboard.isDashboardRefreshing
    || (activeTab === 'employees' && records.isRecordsBusy);
  const contentColumnClass = !isMobile && view.isDatasetSidebarOpen
    ? 'lg:col-start-2'
    : 'lg:col-span-2 lg:col-start-1';

  const handleSelectPeriod = (nextPeriod: string) => {
    dashboard.setSelectedPeriod(nextPeriod);
    setQuarter(nextPeriod.slice(0, 2));
    setYear(nextPeriod.slice(3));
    records.setRecordPage(1);
    dataMgmt.setFullValidation(null);
    dataMgmt.setCorrectionSyncError(null);
    dataMgmt.setCorrectionSyncNotice(null);
    dataMgmt.setCorrectionSyncPreview(null);
  };

  return (
    <main className="performance-analysis-page relative isolate min-h-screen bg-surface-950 text-slate-100">
      <div
        className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(ellipse_80%_40%_at_50%_-5%,rgba(14,165,233,0.12),transparent)]"
        aria-hidden="true"
      />
      <div className="mx-auto grid max-w-[105.8rem] grid-cols-1 gap-4 px-4 pb-12 pt-5 sm:px-6 sm:pt-6 lg:grid-cols-[280px_minmax(0,1fr)] lg:items-start lg:gap-x-6">
        {isMobile ? (
          <MobilePerformanceHeader
            analysis={dashboard.analysis}
            selectedPeriod={dashboard.selectedPeriod ?? null}
            isPeriodLoading={isPeriodLoading}
            isSuperAdmin={isSuperAdmin}
            activeTab={activeTab}
            tabs={PERFORMANCE_TABS}
            onSelectPeriod={handleSelectPeriod}
            onOpenDataManagement={() => dataMgmt.setIsDataManagementOpen(true)}
            onOpenReport={() => view.setIsPerformanceReportOpen(true)}
            onOpenGuide={() => view.setIsPerformanceGuideOpen(true)}
            onSelectTab={setActiveTab}
          />
        ) : (
          <PerformanceHeader
            isDatasetSidebarOpen={view.isDatasetSidebarOpen}
            contentColumnClass={contentColumnClass}
            onToggleSidebar={view.toggleDatasetSidebar}
            onOpenGuide={() => view.setIsPerformanceGuideOpen(true)}
          />
        )}
        <ModuleLoadTelemetryBar
          tasks={dashboard.moduleLoadTasks}
          elapsedMs={dashboard.moduleLoadElapsedMs}
          durationMs={dashboard.moduleLoadDurationMs}
          contentColumnClass={contentColumnClass}
        />
        {isDataRefreshing && !isModuleLoadInProgress && (
          <PerformanceRefreshBar
            className={contentColumnClass}
            title={activeTab === 'employees' ? 'Memperbarui daftar pegawai…' : 'Menghitung ulang Analisis Kinerja…'}
            detail={
              activeTab === 'employees'
                ? 'Tabel di bawah masih menampilkan hasil filter sebelumnya sampai data baru diterima.'
                : 'Angka, grafik, dan tabel di bawah masih berasal dari filter atau periode sebelumnya.'
            }
          />
        )}
        {!isMobile && view.isDatasetSidebarOpen && (
          <PerformanceDatasetSidebar
            analysis={dashboard.analysis}
            isSuperAdmin={isSuperAdmin}
            selectedPeriod={dashboard.selectedPeriod}
            isPeriodLoading={isPeriodLoading}
            datasetDeleteBusyPeriod={dataMgmt.datasetDeleteBusyPeriod}
            datasetDeleteError={dataMgmt.datasetDeleteError}
            datasetDeleteNotice={dataMgmt.datasetDeleteNotice}
            onToggleSidebar={view.toggleDatasetSidebar}
            onOpenDataManagement={() => dataMgmt.setIsDataManagementOpen(true)}
            onSelectPeriod={handleSelectPeriod}
            onDeletePeriod={(periodToDelete) => void dataMgmt.deleteDatasetPeriod(periodToDelete)}
          />
        )}
        <div className={`min-w-0 space-y-4 ${contentColumnClass}`}>
          {dashboard.error && (
            <div role="alert" className="rounded-xl border border-rose-500/35 bg-rose-500/10 p-4 text-sm text-rose-200">
              {dashboard.error}
            </div>
          )}
          {!isMobile && <PerformanceTabs activeTab={activeTab} onChange={setActiveTab} />}
          {activeTab === 'overview' && (
            <OverviewTab
              isMobile={isMobile}
              analysis={dashboard.analysis}
              isLoading={dashboard.isLoading}
              isDashboardRefreshing={dashboard.isDashboardRefreshing}
              error={dashboard.error}
              isCompareMode={view.isOverviewCompareMode}
              selectedUnit={dashboard.selectedUnit}
              selectedEselonIII={dashboard.selectedEselonIII}
              selectedEselonIV={dashboard.selectedEselonIV}
              selectedEselon={dashboard.selectedEselon}
              insight={dashboard.insight}
              insightDraft={dashboard.insightDraft}
              insightLoading={dashboard.insightLoading}
              insightBusy={dashboard.insightBusy}
              insightError={dashboard.insightError}
              insightNotice={dashboard.insightNotice}
              canEditPerformance={canEditPerformance}
              onToggleCompareMode={() => view.setIsOverviewCompareMode((c) => !c)}
              onOpenReport={() => view.setIsPerformanceReportOpen(true)}
              onOpenNpkMaksimalRanking={() => view.setIsNpkMaksimalRankingOpen(true)}
              onChangeSelectedUnit={dashboard.setSelectedUnit}
              onChangeSelectedEselonIII={dashboard.setSelectedEselonIII}
              onChangeSelectedEselonIV={dashboard.setSelectedEselonIV}
              onChangeSelectedEselon={dashboard.setSelectedEselon}
              onChangeInsightDraft={(val) => { dashboard.setInsightDraft(val); dashboard.setInsightNotice(null); }}
              onSaveInsight={() => void dashboard.saveInsight()}
            />
          )}
          {activeTab === 'units' && (
            <UnitsTab
              isMobile={isMobile}
              analysis={dashboard.analysis}
              isLoading={dashboard.isLoading}
              isDashboardRefreshing={dashboard.isDashboardRefreshing}
              selectedUnitEselon={dashboard.selectedUnitEselon}
              unitSearch={dashboard.unitSearch}
              isUnitLiteView={view.isUnitLiteView}
              unitExportBusy={dashboard.unitExportBusy}
              unitExportError={dashboard.unitExportError}
              unitColumnWidthError={unitCols.unitColumnWidthError}
              visibleUnitColumns={unitCols.visibleUnitColumns}
              visibleUnitColumnWidths={unitCols.visibleUnitColumnWidths}
              visibleUnitTableWidth={unitCols.visibleUnitTableWidth}
              unitSort={dashboard.unitSort}
              searchedUnits={dashboard.searchedUnitHierarchy.units}
              setUnitTableElement={unitCols.setUnitTableElement}
              isUnitExpanded={dashboard.isUnitExpanded}
              onChangeSelectedUnitEselon={dashboard.setSelectedUnitEselon}
              onChangeUnitSearch={(val) => { dashboard.setUnitSearch(val); dashboard.setCollapsedSearchUnitKeys([]); }}
              onToggleLiteView={() => view.setIsUnitLiteView((c) => !c)}
              onResetColumnWidths={unitCols.resetUnitColumnWidths}
              onOpenDatasetComparison={() => {
                if (!dashboard.analysis) return;
                dashboard.setComparisonTarget({ label: 'Seluruh Dataset', comparison: dashboard.analysis.overview_comparison, loading: false, error: null });
              }}
              onExportUnitAnalysis={() => void dashboard.exportUnitAnalysis()}
              onSortColumn={(key) => dashboard.setUnitSort((curr) => ({ key, direction: curr?.key === key && curr.direction === 'asc' ? 'desc' : 'asc' }))}
              onSelectSortKey={(key) => dashboard.setUnitSort(key ? { key: key as UnitSortKey, direction: 'desc' } : null)}
              onToggleUnitExpanded={dashboard.toggleUnitExpanded}
              onOpenUnitComparison={(target) => void dashboard.openUnitComparison(target)}
              renderResizeHandle={(column) => <ColumnResizeHandle {...unitCols.getResizeHandleProps(column)} />}
            />
          )}
          {activeTab === 'employees' && (
            <EmployeesTab
              isMobile={isMobile}
              isVisitor={isVisitor}
              canEditPerformance={canEditPerformance}
              isRecordsBusy={records.isRecordsBusy}
              isLoadingRecords={records.isLoadingRecords}
              recordData={records.recordData}
              recordSearchDraft={records.recordSearchDraft}
              hasActiveRecordFilters={records.hasActiveRecordFilters}
              isRecordsLiteView={view.isRecordsLiteView}
              isCorrectionLogOpen={corrections.isCorrectionLogOpen}
              batchCorrectionBusy={corrections.batchCorrectionBusy}
              formulaRestoreBusy={records.formulaRestoreBusy}
              resyncCalculatedBusy={records.resyncCalculatedBusy}
              recordsExportBusy={records.recordsExportBusy}
              recordsExportError={records.recordsExportError}
              recordColumnWidthError={recordCols.recordColumnWidthError}
              performanceCacheWarning={view.performanceCacheWarning}
              recordsFromCache={records.recordsFromCache}
              correctionEditNotice={corrections.correctionEditNotice}
              recordMutationNotice={records.recordMutationNotice}
              formulaRestoreNotice={records.formulaRestoreNotice}
              formulaRestoreError={records.formulaRestoreError}
              batchCorrectionNotice={corrections.batchCorrectionNotice}
              recordError={records.recordError}
              visibleRecordColumns={recordCols.visibleRecordColumns}
              visibleRecordTableWidth={recordCols.visibleRecordTableWidth}
              recordColumnWidths={recordCols.recordColumnWidths}
              recordSort={records.recordSort}
              recordFilterDrafts={records.recordFilterDrafts}
              setRecordTableElement={recordCols.setRecordTableElement}
              onSearchChange={records.handleRecordSearchChange}
              onAdd={() => { records.setRecordMutationNotice(null); records.setRecordEditorState({ mode: 'create' }); }}
              onEditRecord={(record) => { records.setRecordMutationNotice(null); records.setRecordEditorState({ mode: 'edit', record }); }}
              onOpenCorrectionEditor={corrections.openCorrectionEditor}
              onBatchCorrection={corrections.openBatchCorrection}
              onCorrectionLog={corrections.openCorrectionLog}
              onRestoreFormulas={() => void records.restorePeriodFormulas()}
              onResync={() => void records.resyncPeriodCalculatedFields()}
              onToggleLiteView={recordCols.toggleRecordsLiteView}
              onResetColumnWidths={recordCols.resetRecordColumnWidths}
              onClearFilters={records.clearRecordFilters}
              onWildcardCompare={records.openWildcardCompare}
              onExport={() => void records.exportRecords()}
              onSortBy={records.sortRecordsBy}
              onUpdateFilter={records.updateRecordFilter}
              onUpdateNumericRangeFilter={records.updateNumericRangeFilter}
              onChangePage={records.setRecordPage}
              renderResizeHandle={(column) => <ColumnResizeHandle {...recordCols.getResizeHandleProps(column)} />}
            />
          )}
          {activeTab === 'mining-skep-nkp' && <MiningPdfSkepTab />}
        </div>
      </div>

      <PerformanceModalsHost
        isSuperAdmin={isSuperAdmin}
        quarter={quarter}
        year={year}
        onChangeQuarter={setQuarter}
        onChangeYear={setYear}
        dashboard={dashboard}
        records={records}
        corrections={corrections}
        dataMgmt={dataMgmt}
        view={view}
      />
    </main>
  );
}
