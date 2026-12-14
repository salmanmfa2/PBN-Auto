import { useState } from 'react';
import type { HorizonMode, StandardMode } from '../../../../components/insight/abkMapHelpers';
import { BottomSheet } from '../../../../components/mobile/BottomSheet';
import type { AbkMutationSimulationDetailResponse, AbkMutationSimulationSummary } from '../../../../types';
import { getScenarioStatusMeta, type SimulationTab } from '../simulationUtils';

interface SimulationMobileHeaderProps {
  simulations: AbkMutationSimulationSummary[];
  selectedSimId: number | null;
  detail: AbkMutationSimulationDetailResponse | null;
  activeTab: SimulationTab;
  impactedCount: number;
  mode: StandardMode;
  horizon: HorizonMode;
  canRevert: boolean;
  isReverting: boolean;
  onSelectScenario: (id: number) => void;
  onOpenCreate: () => void;
  onSelectTab: (tab: SimulationTab) => void;
  onOpenExcel: () => void;
  onDownloadTemplate: () => void;
  onRevert: () => void;
  onCloseSimulation: () => void;
}

export function SimulationMobileHeader({
  simulations, selectedSimId, detail, activeTab, impactedCount, mode, horizon,
  canRevert, isReverting, onSelectScenario, onOpenCreate, onSelectTab,
  onOpenExcel, onDownloadTemplate, onRevert, onCloseSimulation,
}: SimulationMobileHeaderProps) {
  const [showScenarioSheet, setShowScenarioSheet] = useState(false);
  const [showActionsSheet, setShowActionsSheet] = useState(false);
  const statusMeta = getScenarioStatusMeta(detail);
  const dotColor = statusMeta.tone === 'emerald' ? 'bg-emerald-400' : statusMeta.tone === 'amber' ? 'bg-amber-400' : 'bg-slate-400';

  const quickActions = [
    ...(detail ? [{ label: 'Upload Mutasi via Excel', trail: '→', cls: 'text-sky-300', action: onOpenExcel }] : []),
    { label: 'Download Template Excel (.xlsx)', trail: '↓', cls: 'text-sky-300', action: onDownloadTemplate },
    ...(detail ? [{ label: 'Pengaturan & Info Skenario', trail: '→', cls: 'text-slate-300', action: () => onSelectTab('info') }] : []),
  ];

  return (
    <>
      <div className="mobile-topbar sticky top-14 z-30 -mx-1 rounded-2xl border border-slate-800 bg-slate-950/95 p-2.5 shadow-lg backdrop-blur-md">
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={onCloseSimulation}
            aria-label="Kembali ke Peta ABK"
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-slate-700 bg-slate-900 text-slate-200 hover:bg-slate-800"
          >
            <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
            </svg>
          </button>

          <button
            type="button"
            onClick={() => setShowScenarioSheet(true)}
            aria-label="Pilih atau buat skenario simulasi"
            className="mobile-pill flex min-h-[44px] min-w-0 flex-1 items-center justify-between gap-2 rounded-xl border border-slate-700 bg-slate-900 px-3 py-1.5 text-left"
          >
            <span className="flex min-w-0 items-center gap-2">
              <span className={`h-2 w-2 shrink-0 rounded-full ${dotColor}`} />
              <span className="truncate text-xs font-bold text-slate-100">
                {detail?.name ?? (simulations.length === 0 ? 'Buat Skenario' : 'Pilih Skenario')}
              </span>
            </span>
            <span className="shrink-0 text-[10px] font-semibold text-slate-400">{statusMeta.shortLabel} ▾</span>
          </button>

          <button
            type="button"
            onClick={() => setShowActionsSheet(true)}
            aria-label="Opsi simulasi mutasi"
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-slate-700 bg-slate-900 text-base font-bold text-slate-200 hover:bg-slate-800"
          >
            ⋯
          </button>
        </div>

        {detail && (
          <div className="mt-2 flex items-center justify-between gap-2 border-t border-slate-800/80 pt-2">
            <nav role="tablist" aria-label="Tab Simulasi Mutasi" className="no-scrollbar flex flex-1 flex-nowrap gap-1 overflow-x-auto">
              {([
                ['moves', `Mutasi (${detail.items.length})`],
                ['impact', `Dampak${detail.is_finalized ? ` (${impactedCount})` : ''}`],
                ['map', 'Peta'],
                ['info', 'Info'],
              ] as Array<[SimulationTab, string]>).map(([tabKey, label]) => (
                <button
                  key={tabKey}
                  type="button"
                  role="tab"
                  aria-selected={activeTab === tabKey}
                  onClick={() => onSelectTab(tabKey)}
                  className={`min-h-[38px] shrink-0 whitespace-nowrap rounded-lg px-3 py-1.5 text-xs font-bold transition ${
                    activeTab === tabKey ? 'bg-sky-500 text-white shadow-xs' : 'text-slate-300 hover:bg-slate-800'
                  }`}
                >
                  {label}
                </button>
              ))}
            </nav>
            <span className="hidden shrink-0 rounded-md border border-sky-500/30 bg-sky-500/10 px-2 py-1 text-[10px] font-bold text-sky-300 sm:inline-block">
              {mode === 'total' ? 'Total' : 'Staf'} · {horizon === 'current' ? 'Kini' : '-1Th'}
            </span>
          </div>
        )}
      </div>

      <BottomSheet
        isOpen={showScenarioSheet}
        onClose={() => setShowScenarioSheet(false)}
        title="Skenario Simulasi Mutasi"
        subtitle={`${simulations.length} skenario tersedia`}
        footer={(
          <button
            type="button"
            onClick={() => { setShowScenarioSheet(false); onOpenCreate(); }}
            className="btn-primary min-h-[44px] w-full justify-center rounded-xl text-xs font-semibold"
          >
            + Skenario Baru
          </button>
        )}
      >
        {simulations.length === 0 ? (
          <p className="py-6 text-center text-xs text-slate-400">Belum ada skenario simulasi. Buat skenario baru di bawah.</p>
        ) : (
          <div className="space-y-2">
            {simulations.map((sim) => (
              <button
                key={sim.id}
                type="button"
                onClick={() => { onSelectScenario(sim.id); setShowScenarioSheet(false); }}
                className={`mobile-card flex min-h-[52px] w-full items-center justify-between gap-3 rounded-xl border p-3 text-left transition ${
                  sim.id === selectedSimId ? 'border-sky-400 bg-sky-500/15 ring-1 ring-sky-400/40' : 'border-slate-800 bg-slate-950/60 hover:bg-slate-800/60'
                }`}
              >
                <div className="min-w-0 flex-1">
                  <p className="truncate text-xs font-bold text-slate-100">{sim.name}</p>
                  <p className="mt-0.5 text-[11px] text-slate-400">{sim.item_count} pegawai · {sim.updated_by}</p>
                </div>
                <span className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-bold ${
                  sim.is_finalized && !sim.has_pending_changes ? 'bg-emerald-500/15 text-emerald-300' : sim.has_pending_changes ? 'bg-amber-500/15 text-amber-300' : 'bg-slate-800 text-slate-300'
                }`}>
                  {sim.is_finalized ? (sim.has_pending_changes ? 'Draft*' : 'Final') : 'Draft'}
                </span>
              </button>
            ))}
          </div>
        )}
      </BottomSheet>

      <BottomSheet
        isOpen={showActionsSheet}
        onClose={() => setShowActionsSheet(false)}
        title="Alat Skenario"
        subtitle={`${mode === 'total' ? 'Total Standar' : 'Staf'} · ${horizon === 'current' ? 'Saat Ini' : '-1 Th Pensiun'}`}
      >
        <div className="space-y-2">
          {quickActions.map((item) => (
            <button
              key={item.label}
              type="button"
              onClick={() => { setShowActionsSheet(false); item.action(); }}
              className="mobile-pill flex min-h-[44px] w-full items-center justify-between rounded-xl border border-slate-800 bg-slate-950/60 px-3.5 py-2.5 text-left text-xs font-semibold text-slate-200"
            >
              <span>{item.label}</span>
              <span className={item.cls}>{item.trail}</span>
            </button>
          ))}
          {detail && canRevert && (
            <button
              type="button"
              disabled={isReverting}
              onClick={() => { setShowActionsSheet(false); onRevert(); }}
              className="flex min-h-[44px] w-full items-center justify-between rounded-xl border border-amber-500/40 bg-amber-500/15 px-3.5 py-2.5 text-left text-xs font-semibold text-amber-200 disabled:opacity-50"
            >
              <span>{isReverting ? 'Mengembalikan…' : 'Kembalikan ke Finalisasi Terakhir'}</span>
              <span>↺</span>
            </button>
          )}
        </div>
      </BottomSheet>
    </>
  );
}
