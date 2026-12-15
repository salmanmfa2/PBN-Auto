import type { PbnDashboardFilters } from '../../../types';
import { useViewport } from '../../../hooks/useViewport';
import { AbkMapSummaryStrip } from '../../../components/insight/AbkMapSummaryStrip';
import { MutationSimulationPanel } from '../../../components/insight/MutationSimulationPanel';
import { MobileAbkUnitSheet } from '../components/MobileAbkUnitSheet';
import { AbkMapCanvas } from './components/AbkMapCanvas';
import { AbkMapHeader } from './components/AbkMapHeader';
import { AbkMapUnitList } from './components/AbkMapUnitList';
import { useAbkMapState } from './hooks/useAbkMapState';

export interface AbkMapWorkspaceProps {
  filters: PbnDashboardFilters;
  canManageStandards?: boolean;
  canSimulateMutation?: boolean;
  refreshNonce?: number;
  onOpenStandards?: () => void;
}

export function AbkMapWorkspace({
  filters,
  canManageStandards = false,
  canSimulateMutation = false,
  refreshNonce = 0,
  onOpenStandards,
}: AbkMapWorkspaceProps) {
  const { isMobile } = useViewport();
  const state = useAbkMapState({ filters, refreshNonce });

  return (
    <section className="ih-panel rounded-2xl border border-slate-800 bg-slate-900/75 p-5">
      <AbkMapHeader
        data={state.data}
        isZonaMode={state.isZonaMode}
        canSimulateMutation={canSimulateMutation}
        canManageStandards={canManageStandards}
        showSimulation={state.showSimulation}
        onToggleSimulation={() => state.setShowSimulation((open) => !open)}
        onOpenStandards={onOpenStandards}
        mode={state.mode}
        onChangeMode={state.setMode}
        horizon={state.horizon}
        onChangeHorizon={state.setHorizon}
        scheme={state.scheme}
        onChangeScheme={state.setScheme}
      />

      {state.showSimulation && canSimulateMutation ? (
        <MutationSimulationPanel
          units={state.data?.units ?? []}
          provinces={state.provinces}
          mode={state.mode}
          horizon={state.horizon}
          scheme={state.scheme === 'zona' ? 'ideal_range' : state.scheme}
          onClose={() => state.setShowSimulation(false)}
        />
      ) : (
        <>
          <AbkMapSummaryStrip
            scheme={state.scheme}
            activeRegionLabel={state.activeRegionLabel}
            overallMetrics={state.overallMetrics}
            statusFilter={state.statusFilter}
            statusCounts={state.statusCounts}
            schemeLabels={state.schemeLabels}
            onSelectStatus={state.setStatusFilter}
            zonaFilter={state.zonaFilter}
            zonaCounts={state.zonaCounts}
            onToggleZona={(key) => state.setZonaFilter((cur) => (cur === key ? 'all' : key))}
          />

          {state.error && (
            <p role="alert" className="mb-4 rounded-xl border border-rose-700/50 bg-rose-900/20 px-4 py-2.5 text-xs text-rose-200">
              {state.error}
            </p>
          )}

          <div className="grid gap-4 xl:grid-cols-[1.65fr_1fr]">
            <AbkMapCanvas
              svgRef={state.svgRef}
              exportMenuRef={state.exportMenuRef}
              provinces={state.provinces}
              pathGenerator={state.pathGenerator}
              transform={state.transform}
              projectedMarkers={state.projectedMarkers}
              provinceStatusMap={state.provinceStatusMap}
              hierarchyArcs={state.hierarchyArcs}
              selectedUnit={state.selectedUnit}
              selectedUnitId={state.selectedUnitId}
              onSelectUnit={state.setSelectedUnitId}
              hoveredUnit={state.hoveredUnit}
              hoveredUnitId={state.hoveredUnitId}
              onHoverUnit={state.setHoveredUnitId}
              hoveredProvince={state.hoveredProvince}
              onHoverProvince={state.setHoveredProvince}
              viewportKey={state.viewportKey}
              onApplyPreset={state.applyPreset}
              onStepZoom={state.stepZoom}
              isLoading={state.isLoading}
              isExportingImage={state.isExportingImage}
              showExportMenu={state.showExportMenu}
              onToggleExportMenu={() => state.setShowExportMenu((open) => !open)}
              onExportImage={(theme) => void state.handleExportMapImage(theme)}
              mode={state.mode}
              horizon={state.horizon}
              scheme={state.scheme}
              isZonaMode={state.isZonaMode}
              kelasFilter={state.kelasFilter}
              kelasOptions={state.kelasOptions}
              onChangeKelasFilter={state.setKelasFilter}
              zonaFilter={state.zonaFilter}
              onChangeZonaFilter={state.setZonaFilter}
              isMobile={isMobile}
              mapInteractive={state.mapInteractive}
              onToggleInteractive={() => state.setMapInteractive((v) => !v)}
              canManageStandards={canManageStandards}
              togglingUnitId={state.togglingUnitId}
              onToggleUnitActive={(unit) => void state.handleToggleUnitActive(unit)}
            />

            <AbkMapUnitList
              filteredUnits={state.filteredUnits}
              inactiveCount={state.inactiveCount}
              selectedUnitId={state.selectedUnitId}
              onSelectUnit={state.setSelectedUnitId}
              search={state.search}
              onChangeSearch={state.setSearch}
              statusFilter={state.statusFilter}
              onChangeStatusFilter={state.setStatusFilter}
              sortMode={state.sortMode}
              onSetTemplateSort={() => state.setSortMode('template')}
              onToggleMetricSort={() =>
                state.setSortMode((cur) => (cur === 'pct_asc' ? 'pct_desc' : 'pct_asc'))
              }
              showInactive={state.showInactive}
              onChangeShowInactive={state.setShowInactive}
              mode={state.mode}
              horizon={state.horizon}
              scheme={state.scheme}
              isZonaMode={state.isZonaMode}
              schemeLabels={state.schemeLabels}
              isMobile={isMobile}
              unitViewMode={state.unitViewMode}
              onChangeUnitViewMode={state.setUnitViewMode}
            />
          </div>

          {isMobile && (
            <MobileAbkUnitSheet
              unit={state.selectedUnit}
              mode={state.mode}
              horizon={state.horizon}
              scheme={state.scheme}
              isZonaMode={state.isZonaMode}
              schemeLabels={state.schemeLabels}
              canManageStandards={canManageStandards}
              togglingUnitId={state.togglingUnitId}
              onToggleUnitActive={(unit) => void state.handleToggleUnitActive(unit)}
              onClose={() => state.setSelectedUnitId(null)}
            />
          )}
        </>
      )}
    </section>
  );
}
