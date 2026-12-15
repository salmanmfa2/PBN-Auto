import { useEffect } from 'react';
import type { FeatureCollection, Geometry } from 'geojson';
import type {
  AbkThresholdScheme,
  HorizonMode,
  ProvinceProperties,
  StandardMode,
} from '../../../components/insight/abkMapHelpers';
import { useViewport } from '../../../hooks/useViewport';
import type { PbnAbkUnitItem } from '../../../types';
import { SimulationCreateModal } from './components/SimulationCreateModal';
import { SimulationExcelModal } from './components/SimulationExcelModal';
import { SimulationImpactTab } from './components/SimulationImpactTab';
import { SimulationManualModal } from './components/SimulationManualModal';
import { SimulationInfoTab, SimulationMapTab } from './components/SimulationMapAndInfoTabs';
import { SimulationMobileView } from './components/SimulationMobileView';
import { SimulationMovesTab } from './components/SimulationMovesTab';
import { SimulationScenarioBar } from './components/SimulationScenarioBar';
import { useMutationSimulation } from './useMutationSimulation';

export interface SimulationPanelWorkspaceProps {
  units: PbnAbkUnitItem[];
  provinces: FeatureCollection<Geometry, ProvinceProperties> | null;
  mode: StandardMode;
  horizon: HorizonMode;
  scheme: AbkThresholdScheme;
  onClose: () => void;
}

export function SimulationPanelWorkspace({
  units,
  provinces,
  mode,
  horizon,
  scheme,
  onClose,
}: SimulationPanelWorkspaceProps) {
  const { isMobile } = useViewport();
  const sim = useMutationSimulation({ units, mode, horizon, scheme });
  const {
    selectedSimId,
    detail,
    activeTab,
    isLoadingList,
    error,
    notice,
    showCreateModal,
    setShowCreateModal,
    showManualModal,
    setShowManualModal,
    showExcelModal,
    setShowExcelModal,
  } = sim;

  useEffect(() => {
    if (isMobile || (!showCreateModal && !showManualModal && !showExcelModal)) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setShowCreateModal(false);
        setShowManualModal(false);
        setShowExcelModal(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    isMobile,
    showCreateModal,
    showManualModal,
    showExcelModal,
    setShowCreateModal,
    setShowManualModal,
    setShowExcelModal,
  ]);

  if (isMobile) {
    return (
      <SimulationMobileView
        sim={sim}
        units={units}
        provinces={provinces}
        mode={mode}
        horizon={horizon}
        scheme={scheme}
        onClose={onClose}
      />
    );
  }

  return (
    <div className="space-y-4">
      <SimulationScenarioBar
        sim={sim}
        mode={mode}
        horizon={horizon}
        onClose={onClose}
      />

      {error && (
        <div role="alert" className="rounded-xl border border-rose-500/35 bg-rose-500/10 px-4 py-2.5 text-xs text-rose-200">
          {error}
        </div>
      )}

      {notice && (
        <div className="rounded-xl border border-emerald-500/35 bg-emerald-500/10 px-4 py-2.5 text-xs text-emerald-200">
          {notice}
        </div>
      )}

      {!selectedSimId && !isLoadingList && (
        <div className="rounded-2xl border border-dashed border-slate-700 bg-slate-950/50 p-8 text-center">
          <p className="text-sm font-semibold text-slate-200">Belum ada skenario simulasi yang dipilih</p>
          <p className="mt-1 text-xs text-slate-400">
            Klik <strong>+ Skenario Baru</strong> untuk memulai simulasi mutasi SDM bersama tim.
          </p>
        </div>
      )}

      {detail && activeTab === 'moves' && <SimulationMovesTab sim={sim} />}
      {detail && activeTab === 'impact' && <SimulationImpactTab sim={sim} />}
      {detail && activeTab === 'map' && (
        <SimulationMapTab
          sim={sim}
          units={units}
          provinces={provinces}
          mode={mode}
          horizon={horizon}
          scheme={scheme}
        />
      )}
      {detail && activeTab === 'info' && <SimulationInfoTab sim={sim} />}

      <SimulationCreateModal sim={sim} />
      <SimulationManualModal sim={sim} />
      <SimulationExcelModal sim={sim} />
    </div>
  );
}
