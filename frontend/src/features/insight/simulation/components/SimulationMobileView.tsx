import type { FeatureCollection, Geometry } from 'geojson';
import type {
  AbkThresholdScheme,
  HorizonMode,
  ProvinceProperties,
  StandardMode,
} from '../../../../components/insight/abkMapHelpers';
import type { PbnAbkUnitItem } from '../../../../types';
import type { MutationSimulationController } from '../useMutationSimulation';
import { MobileBeforeAfterMap } from './MobileBeforeAfterMap';
import { MobileExcelUploadSheet } from './MobileExcelUploadSheet';
import { MobileImpactList } from './MobileImpactList';
import { MobileManualMoveSheet } from './MobileManualMoveSheet';
import { MobileMovesList } from './MobileMovesList';
import { SimulationMobileActionBar } from './SimulationMobileActionBar';
import { SimulationMobileCreateSheet, SimulationMobileInfoTab } from './SimulationMobileDialogs';
import { SimulationMobileHeader } from './SimulationMobileHeader';

interface SimulationMobileViewProps {
  sim: MutationSimulationController;
  units: PbnAbkUnitItem[];
  provinces: FeatureCollection<Geometry, ProvinceProperties> | null;
  mode: StandardMode;
  horizon: HorizonMode;
  scheme: AbkThresholdScheme;
  onClose: () => void;
}

export function SimulationMobileView({
  sim, units, provinces, mode, horizon, scheme, onClose,
}: SimulationMobileViewProps) {
  return (
    <div className="space-y-3 pb-24">
      <SimulationMobileHeader
        simulations={sim.simulations}
        selectedSimId={sim.selectedSimId}
        detail={sim.detail}
        activeTab={sim.activeTab}
        impactedCount={sim.computedImpacted.length}
        mode={mode}
        horizon={horizon}
        canRevert={sim.canRevert}
        isReverting={sim.isReverting}
        onSelectScenario={(id) => sim.setSelectedSimId(id)}
        onOpenCreate={() => sim.setShowCreateModal(true)}
        onSelectTab={sim.setActiveTab}
        onOpenExcel={() => { sim.setError(null); sim.setShowExcelModal(true); }}
        onDownloadTemplate={() => void sim.handleDownloadTemplate()}
        onRevert={() => void sim.handleRevertToFinalized()}
        onCloseSimulation={onClose}
      />

      {sim.error && (
        <div role="alert" className="rounded-xl border border-rose-500/35 bg-rose-500/10 px-3.5 py-2.5 text-xs text-rose-200">
          {sim.error}
        </div>
      )}
      {sim.notice && (
        <div className="rounded-xl border border-emerald-500/35 bg-emerald-500/10 px-3.5 py-2.5 text-xs text-emerald-200">
          {sim.notice}
        </div>
      )}

      {!sim.selectedSimId && !sim.isLoadingList && (
        <div className="rounded-2xl border border-dashed border-slate-700 bg-slate-950/50 p-8 text-center space-y-3">
          <p className="text-sm font-semibold text-slate-200">Belum ada skenario simulasi yang dipilih</p>
          <button
            type="button"
            onClick={() => sim.setShowCreateModal(true)}
            className="btn-primary min-h-[44px] rounded-xl px-4 text-xs font-bold"
          >
            + Buat Skenario Baru
          </button>
        </div>
      )}

      {sim.detail && sim.activeTab === 'moves' && (
        <MobileMovesList
          detail={sim.detail}
          isLoadingDetail={sim.isLoadingDetail}
          removingItemId={sim.removingItemId}
          updatingItemId={sim.updatingItemId}
          activeUnits={sim.activeUnits}
          mode={mode}
          horizon={horizon}
          scheme={scheme}
          onRemoveItem={(id) => void sim.handleRemoveItem(id)}
          onReassignTarget={(item, target) => void sim.handleReassignItemTarget(item, target)}
        />
      )}

      {sim.detail && sim.activeTab === 'impact' && (
        <MobileImpactList
          detail={sim.detail}
          computedImpacted={sim.computedImpacted}
          statusChangedCount={sim.statusChangedCount}
          schemeLabels={sim.schemeLabels}
        />
      )}

      {sim.detail && sim.activeTab === 'map' && (
        sim.detail.is_finalized ? (
          <MobileBeforeAfterMap
            provinces={provinces}
            units={units}
            impactedUnits={sim.detail.impacted_units}
            mode={mode}
            horizon={horizon}
            scheme={scheme}
          />
        ) : (
          <div className="rounded-2xl border border-dashed border-slate-700 bg-slate-950/60 px-4 py-10 text-center space-y-2">
            <p className="text-sm font-semibold text-slate-200">Peta Sebelum &amp; Sesudah belum diproses</p>
            <p className="text-xs text-slate-400">
              Ketuk <strong>Finalisasi</strong> untuk memproses dan membandingkan peta Sebelum vs Sesudah.
            </p>
          </div>
        )
      )}

      {sim.detail && sim.activeTab === 'info' && <SimulationMobileInfoTab sim={sim} />}

      <SimulationMobileActionBar
        detail={sim.detail}
        activeTab={sim.activeTab}
        canFinalize={sim.canFinalize}
        canRevert={sim.canRevert}
        isFinalizing={sim.isFinalizing}
        isReverting={sim.isReverting}
        onOpenManualAdd={() => { sim.setError(null); sim.setShowManualModal(true); }}
        onOpenExcel={() => { sim.setError(null); sim.setShowExcelModal(true); }}
        onFinalize={() => void sim.handleFinalize()}
        onRevert={() => void sim.handleRevertToFinalized()}
      />

      <SimulationMobileCreateSheet sim={sim} />

      {sim.detail && (
        <MobileManualMoveSheet
          isOpen={sim.showManualModal}
          onClose={() => sim.setShowManualModal(false)}
          empQuery={sim.empQuery}
          onChangeEmpQuery={(val) => { sim.setEmpQuery(val); sim.setSelectedEmp(null); }}
          empResults={sim.empResults}
          hasSearchedEmp={sim.hasSearchedEmp}
          isSearchingEmp={sim.isSearchingEmp}
          selectedEmp={sim.selectedEmp}
          onSelectEmp={(emp) => {
            sim.setSelectedEmp(emp);
            if (emp) { sim.setEmpQuery(`${emp.name} (${emp.nip})`); sim.setEmpResults([]); } else { sim.setEmpQuery(''); }
          }}
          onSearchEmployees={() => void sim.handleSearchEmployees()}
          activeUnits={sim.activeUnits}
          selectedTargetUnit={sim.selectedTargetUnit}
          onSelectTargetUnit={(unit) => { sim.setSelectedTargetUnit(unit); sim.setUnitQuery(unit?.unit_name ?? ''); }}
          itemNotes={sim.itemNotes}
          onChangeItemNotes={sim.setItemNotes}
          stagedMoves={sim.stagedMoves}
          onStageMove={sim.handleStageManualMove}
          onRemoveStagedMove={sim.handleRemoveStagedMove}
          onClearStagedMoves={() => sim.setStagedMoves([])}
          onSubmitAll={() => void sim.handleSubmitStagedMoves()}
          isAddingItem={sim.isAddingItem}
          mode={mode}
          horizon={horizon}
          scheme={scheme}
        />
      )}

      {sim.detail && (
        <MobileExcelUploadSheet
          isOpen={sim.showExcelModal}
          onClose={() => sim.setShowExcelModal(false)}
          importMode={sim.importMode}
          onChangeImportMode={sim.setImportMode}
          isUploading={sim.isUploading}
          importSummary={sim.importSummary}
          fileInputRef={sim.fileInputRef}
          onDownloadTemplate={() => void sim.handleDownloadTemplate()}
          onExcelUpload={(e) => void sim.handleExcelUpload(e)}
        />
      )}
    </div>
  );
}
