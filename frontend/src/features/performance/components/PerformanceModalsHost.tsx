import { NpkMaksimalUnitsDialog } from '../../../components/performance/NpkMaksimalUnitsDialog';
import { PerformanceRecordEditor } from '../../../components/performance/PerformanceRecordEditor';
import { UnitComparisonDialog } from '../../../components/performance/UnitComparisonDialog';
import type { usePerformanceCorrections } from '../hooks/usePerformanceCorrections';
import type { usePerformanceDashboard } from '../hooks/usePerformanceDashboard';
import type { usePerformanceDataManagement } from '../hooks/usePerformanceDataManagement';
import type { usePerformanceRecords } from '../hooks/usePerformanceRecords';
import type { usePerformanceViewState } from '../hooks/usePerformanceViewState';
import { BatchCorrectionModal } from './BatchCorrectionModal';
import { CorrectionEditLogModal } from './CorrectionEditLogModal';
import { CorrectionEditModal } from './CorrectionEditModal';
import { DataManagementModal } from './DataManagementModal';
import { EprideCorrectionSyncPanel } from './EprideCorrectionSyncPanel';
import { FullDatasetUploadPanel } from './FullDatasetUploadPanel';
import { PerformanceGuideModal } from './PerformanceGuideModal';
import { WildcardCompareModal } from './WildcardCompareModal';
import { PerformanceReportModal } from './report/PerformanceReportModal';

interface PerformanceModalsHostProps {
  isSuperAdmin: boolean;
  quarter: string;
  year: string;
  onChangeQuarter: (quarter: string) => void;
  onChangeYear: (year: string) => void;
  dashboard: ReturnType<typeof usePerformanceDashboard>;
  records: ReturnType<typeof usePerformanceRecords>;
  corrections: ReturnType<typeof usePerformanceCorrections>;
  dataMgmt: ReturnType<typeof usePerformanceDataManagement>;
  view: ReturnType<typeof usePerformanceViewState>;
}

export function PerformanceModalsHost({
  isSuperAdmin,
  quarter,
  year,
  onChangeQuarter,
  onChangeYear,
  dashboard,
  records,
  corrections,
  dataMgmt,
  view,
}: PerformanceModalsHostProps) {
  return (
    <>
      {isSuperAdmin && dataMgmt.isDataManagementOpen && (
        <DataManagementModal onClose={() => dataMgmt.setIsDataManagementOpen(false)}>
          <FullDatasetUploadPanel
            quarter={quarter}
            year={year}
            fullFile={dataMgmt.fullFile}
            fullFileInputRef={dataMgmt.fullFileInput}
            fullEmployeeSource={dataMgmt.fullEmployeeSource}
            performanceEmployeeSources={dataMgmt.performanceEmployeeSources}
            fullValidation={dataMgmt.fullValidation}
            fullBusy={dataMgmt.fullBusy}
            fullError={dataMgmt.fullError}
            fullNotice={dataMgmt.fullNotice}
            onChangeQuarter={(q) => { onChangeQuarter(q); dataMgmt.setFullValidation(null); }}
            onChangeYear={(y) => { onChangeYear(y); dataMgmt.setFullValidation(null); }}
            onChangeSource={(src) => {
              dataMgmt.setFullEmployeeSource(src);
              dataMgmt.setFullValidation(null);
              dataMgmt.setFullError(null);
              dataMgmt.setFullNotice(null);
            }}
            onSelectFile={(f) => {
              dataMgmt.setFullFile(f);
              dataMgmt.setFullValidation(null);
              dataMgmt.setFullError(null);
            }}
            onValidate={() => void dataMgmt.validateFullData()}
            onReplace={() => void dataMgmt.replaceFullData()}
          />
          <EprideCorrectionSyncPanel
            analysisPeriod={dashboard.analysisPeriod}
            action={dataMgmt.correctionSyncAction}
            error={dataMgmt.correctionSyncError}
            notice={dataMgmt.correctionSyncNotice}
            sourcePeriods={dataMgmt.correctionSourcePeriods}
            sourcePeriodsLoading={dataMgmt.correctionSourcePeriodsLoading}
            sourcePeriodsError={dataMgmt.correctionSourcePeriodsError}
            sourceYear={dataMgmt.correctionSourceYear}
            sourceTw={dataMgmt.correctionSourceTw}
            availableSourceTws={dataMgmt.availableCorrectionSourceTws}
            preview={dataMgmt.correctionSyncPreview}
            previewMatchesSelection={dataMgmt.correctionPreviewMatchesSelection}
            conflictResolutions={dataMgmt.correctionConflictResolutions}
            unresolvedConflicts={dataMgmt.unresolvedCorrectionConflicts}
            hideMatchedScores={dataMgmt.hideMatchedCorrectionScores}
            onChangeYear={(nextYear) => {
              const nextPeriod = dataMgmt.correctionSourcePeriods.find((p) => p.year === nextYear);
              dataMgmt.setCorrectionSourceYear(nextPeriod?.year ?? null);
              dataMgmt.setCorrectionSourceTw(nextPeriod?.available_tw[nextPeriod.available_tw.length - 1] ?? null);
              dataMgmt.setCorrectionSyncPreview(null);
              dataMgmt.setCorrectionConflictResolutions({});
              dataMgmt.setCorrectionSyncError(null);
              dataMgmt.setCorrectionSyncNotice(null);
            }}
            onChangeTw={(nextTw) => {
              dataMgmt.setCorrectionSourceTw(nextTw);
              dataMgmt.setCorrectionSyncPreview(null);
              dataMgmt.setCorrectionConflictResolutions({});
              dataMgmt.setCorrectionSyncError(null);
              dataMgmt.setCorrectionSyncNotice(null);
            }}
            onAcceptAll={() => { dataMgmt.setCorrectionConflictAction('accept_all'); dataMgmt.setCorrectionConflictResolutions({}); }}
            onIgnoreAll={() => { dataMgmt.setCorrectionConflictAction('ignore_all'); dataMgmt.setCorrectionConflictResolutions({}); }}
            onToggleHideMatched={() => dataMgmt.setHideMatchedCorrectionScores((c) => !c)}
            onResolveConflict={(nip, val) => {
              dataMgmt.setCorrectionConflictAction(null);
              dataMgmt.setCorrectionConflictResolutions((curr) => ({ ...curr, [nip]: val }));
            }}
            onCheck={() => void dataMgmt.checkPerformanceCorrections()}
            onSync={() => void dataMgmt.syncPerformanceCorrections()}
          />
        </DataManagementModal>
      )}
      {corrections.correctionEditTarget && (
        <CorrectionEditModal
          target={corrections.correctionEditTarget}
          value={corrections.correctionEditValue}
          busy={corrections.correctionEditBusy}
          error={corrections.correctionEditError}
          onChangeValue={corrections.setCorrectionEditValue}
          onClose={() => corrections.setCorrectionEditTarget(null)}
          onSubmit={() => void corrections.submitCorrectionEdit()}
        />
      )}
      {corrections.isBatchCorrectionOpen && (
        <BatchCorrectionModal
          targetPeriod={records.recordData?.period ?? undefined}
          file={corrections.batchCorrectionFile}
          fileInputRef={corrections.batchCorrectionFileInput}
          busy={corrections.batchCorrectionBusy}
          templateBusy={corrections.batchCorrectionTemplateBusy}
          error={corrections.batchCorrectionError}
          onSelectFile={(f) => { corrections.setBatchCorrectionFile(f); corrections.setBatchCorrectionError(null); }}
          onDownloadTemplate={() => void corrections.downloadBatchCorrectionTemplate()}
          onSubmit={() => void corrections.submitBatchCorrection()}
          onClose={() => corrections.setIsBatchCorrectionOpen(false)}
        />
      )}
      {corrections.isCorrectionLogOpen && (
        <CorrectionEditLogModal
          data={corrections.correctionLogData}
          page={corrections.correctionLogPage}
          loading={corrections.correctionLogLoading}
          validated={corrections.correctionLogValidated}
          actionId={corrections.correctionLogActionId}
          error={corrections.correctionLogError}
          notice={corrections.correctionLogNotice}
          onUndo={(id) => void corrections.undoCorrectionEdit(id)}
          onChangePage={(p) => void corrections.refreshCorrectionEditLogs(p)}
          onClose={() => corrections.setIsCorrectionLogOpen(false)}
        />
      )}
      {records.isWildcardCompareOpen && (
        <WildcardCompareModal
          file={records.wildcardCompareFile}
          fileInputRef={records.wildcardCompareFileInput}
          busy={records.wildcardCompareBusy}
          error={records.wildcardCompareError}
          result={records.wildcardCompareResult}
          onSelectFile={(f) => { records.setWildcardCompareFile(f); records.setWildcardCompareResult(null); records.setWildcardCompareError(null); }}
          onRunCompare={() => void records.runWildcardCompare()}
          onDownloadCsv={records.downloadWildcardCompare}
          onClose={() => records.setIsWildcardCompareOpen(false)}
        />
      )}
      {view.isPerformanceGuideOpen && <PerformanceGuideModal onClose={() => view.setIsPerformanceGuideOpen(false)} />}
      {dashboard.comparisonTarget && dashboard.analysis?.dataset && dashboard.analysis?.previous_period && (
        <UnitComparisonDialog
          label={dashboard.comparisonTarget.label}
          comparison={dashboard.comparisonTarget.comparison}
          currentPeriod={dashboard.analysis.dataset.period}
          previousPeriod={dashboard.analysis.previous_period}
          loading={dashboard.comparisonTarget.loading}
          error={dashboard.comparisonTarget.error}
          onClose={dashboard.closeUnitComparison}
        />
      )}
      {view.isNpkMaksimalRankingOpen && dashboard.analysis?.dataset && (
        <NpkMaksimalUnitsDialog
          units={dashboard.analysis.overview_unit_npk_maksimal ?? []}
          period={dashboard.analysis.dataset.period}
          onClose={() => view.setIsNpkMaksimalRankingOpen(false)}
        />
      )}
      {view.isPerformanceReportOpen && dashboard.analysis?.dataset && (
        <PerformanceReportModal
          unitEselonII={dashboard.selectedUnit}
          unitEselonIII={dashboard.selectedEselonIII}
          unitEselonIV={dashboard.selectedEselonIV}
          eselons={dashboard.selectedEselon}
          period={dashboard.analysisPeriod}
          onClose={() => view.setIsPerformanceReportOpen(false)}
        />
      )}
      {records.recordEditorState && records.recordData?.period && (
        <PerformanceRecordEditor
          period={records.recordData.period}
          mode={records.recordEditorState.mode}
          record={records.recordEditorState.mode === 'edit' ? records.recordEditorState.record : undefined}
          filterOptions={records.recordData.filter_options}
          onClose={() => records.setRecordEditorState(null)}
          onSaved={records.handleRecordSaved}
        />
      )}
    </>
  );
}
