import { useState } from 'react';
import type {
  AbkThresholdScheme,
  HorizonMode,
  StandardMode,
} from '../../../../components/insight/abkMapHelpers';
import { FullScreenSheet } from '../../../../components/mobile/FullScreenSheet';
import type { AbkMutationEmployeeLookupItem, PbnAbkUnitItem } from '../../../../types';
import type { StagedManualMove } from '../simulationUtils';
import { MobileStagedQueueSheet } from './MobileStagedQueueSheet';
import { MobileUnitPickerSheet } from './MobileUnitPickerSheet';

interface MobileManualMoveSheetProps {
  isOpen: boolean;
  onClose: () => void;
  empQuery: string;
  onChangeEmpQuery: (val: string) => void;
  empResults: AbkMutationEmployeeLookupItem[];
  hasSearchedEmp: boolean;
  isSearchingEmp: boolean;
  selectedEmp: AbkMutationEmployeeLookupItem | null;
  onSelectEmp: (emp: AbkMutationEmployeeLookupItem | null) => void;
  onSearchEmployees: () => void;
  activeUnits: PbnAbkUnitItem[];
  selectedTargetUnit: PbnAbkUnitItem | null;
  onSelectTargetUnit: (unit: PbnAbkUnitItem | null) => void;
  itemNotes: string;
  onChangeItemNotes: (val: string) => void;
  stagedMoves: StagedManualMove[];
  onStageMove: () => void;
  onRemoveStagedMove: (nip: string) => void;
  onClearStagedMoves: () => void;
  onSubmitAll: () => void;
  isAddingItem: boolean;
  mode: StandardMode;
  horizon: HorizonMode;
  scheme: AbkThresholdScheme;
}

export function MobileManualMoveSheet({
  isOpen, onClose, empQuery, onChangeEmpQuery, empResults, hasSearchedEmp, isSearchingEmp,
  selectedEmp, onSelectEmp, onSearchEmployees, activeUnits, selectedTargetUnit,
  onSelectTargetUnit, itemNotes, onChangeItemNotes, stagedMoves, onStageMove,
  onRemoveStagedMove, onClearStagedMoves, onSubmitAll, isAddingItem, mode, horizon, scheme,
}: MobileManualMoveSheetProps) {
  const [showUnitPicker, setShowUnitPicker] = useState(false);
  const [showQueueSheet, setShowQueueSheet] = useState(false);
  const totalCount = stagedMoves.length + (selectedEmp && selectedTargetUnit ? 1 : 0);

  return (
    <>
      <FullScreenSheet
        isOpen={isOpen}
        onClose={onClose}
        title="Tambah Mutasi Manual"
        subtitle="Pilih pegawai lalu unit tujuan"
        headerRight={(
          <button
            type="button"
            onClick={() => setShowQueueSheet(true)}
            className="mobile-pill min-h-[40px] rounded-xl border border-sky-500/40 bg-sky-500/15 px-3 py-1.5 text-xs font-bold text-sky-200"
          >
            Antrean ({stagedMoves.length})
          </button>
        )}
        footer={(
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={!selectedEmp || !selectedTargetUnit}
              onClick={onStageMove}
              className="min-h-[44px] rounded-xl border border-sky-500/40 bg-sky-500/15 px-3.5 text-xs font-bold text-sky-200 disabled:opacity-40"
            >
              + Antrean
            </button>
            <button
              type="button"
              disabled={isAddingItem || totalCount === 0}
              onClick={onSubmitAll}
              className="btn-primary min-h-[44px] flex-1 justify-center rounded-xl text-xs font-bold disabled:opacity-45"
            >
              {isAddingItem ? 'Menyimpan…' : `Simpan ke Simulasi (${totalCount})`}
            </button>
          </div>
        )}
      >
        <div className="space-y-4">
          <section className="space-y-2">
            <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">1. Pegawai</p>
            {selectedEmp ? (
              <div className="mobile-card flex items-center justify-between gap-3 rounded-xl border border-sky-500/40 bg-sky-500/10 p-3 text-xs">
                <div className="min-w-0 flex-1">
                  <p className="font-bold text-sky-200">{selectedEmp.name}</p>
                  <p className="font-mono text-[11px] text-slate-300">{selectedEmp.nip}</p>
                  <p className="mt-0.5 truncate text-[11px] text-slate-300">
                    Asal: <strong>{selectedEmp.unit_name || '—'}</strong>{selectedEmp.eselon_label ? ` · ${selectedEmp.eselon_label}` : ''}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onSelectEmp(null)}
                  className="min-h-[38px] shrink-0 rounded-lg border border-slate-700 bg-slate-900 px-3 text-xs font-semibold text-slate-200"
                >
                  Ganti
                </button>
              </div>
            ) : (
              <>
                <div className="flex gap-2">
                  <input
                    type="search"
                    enterKeyHint="search"
                    value={empQuery}
                    onChange={(e) => onChangeEmpQuery(e.target.value)}
                    onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); onSearchEmployees(); } }}
                    placeholder="Kata kunci NIP, nama, atau unit…"
                    aria-label="Cari pegawai mutasi"
                    className="input flex-1 py-2.5 text-sm"
                  />
                  <button
                    type="button"
                    disabled={isSearchingEmp}
                    onClick={onSearchEmployees}
                    className="min-h-[44px] shrink-0 rounded-xl border border-sky-500/40 bg-sky-500/15 px-4 text-xs font-bold text-sky-200 disabled:opacity-50"
                  >
                    {isSearchingEmp ? 'Mencari…' : 'Cari'}
                  </button>
                </div>
                {hasSearchedEmp && empResults.length === 0 && !isSearchingEmp && (
                  <p className="text-xs text-amber-300">Tidak ada pegawai yang cocok dengan kata kunci tersebut.</p>
                )}
                {empResults.length > 0 && (
                  <div className="max-h-64 space-y-1.5 overflow-y-auto rounded-xl border border-slate-800 bg-slate-950/60 p-2">
                    {empResults.map((emp) => (
                      <button
                        key={emp.nip}
                        type="button"
                        onClick={() => onSelectEmp(emp)}
                        className="mobile-card w-full rounded-xl border border-slate-800 bg-slate-900/80 p-3 text-left text-xs transition hover:bg-slate-800"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-bold text-slate-100">{emp.name}</span>
                          <span className="font-mono text-[11px] text-slate-400">{emp.nip}</span>
                        </div>
                        <p className="mt-1 text-[11px] text-slate-400">
                          {emp.unit_name || 'Unit tidak diketahui'}{emp.eselon_label ? ` · ${emp.eselon_label}` : ''}{emp.is_staff ? ' · Staf' : ''}{emp.is_retiring_1y ? ' · Pensiun <1 th' : ''}
                        </p>
                      </button>
                    ))}
                  </div>
                )}
              </>
            )}
          </section>

          <section className="space-y-2">
            <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">2. Unit Tujuan</p>
            <button
              type="button"
              onClick={() => setShowUnitPicker(true)}
              className="mobile-card flex min-h-[56px] w-full items-center justify-between gap-2 rounded-xl border border-slate-700 bg-slate-900/80 px-3.5 py-2.5 text-left text-xs"
            >
              {selectedTargetUnit ? (
                <div className="min-w-0 flex-1">
                  <p className="truncate font-bold text-sky-200">{selectedTargetUnit.unit_name}</p>
                  <p className="mt-0.5 truncate text-[11px] text-slate-400">
                    {[selectedTargetUnit.kode_unit, selectedTargetUnit.kelas, selectedTargetUnit.provinsi].filter(Boolean).join(' · ')}
                  </p>
                </div>
              ) : (
                <span className="text-slate-400">Ketuk untuk memilih unit tujuan…</span>
              )}
              <span className="shrink-0 text-xs font-semibold text-sky-300">Pilih →</span>
            </button>
          </section>

          <section className="space-y-1.5">
            <label htmlFor="mobile-sim-notes" className="block text-[11px] font-bold uppercase tracking-wider text-slate-400">3. Catatan (Opsional)</label>
            <input
              id="mobile-sim-notes"
              type="text"
              value={itemNotes}
              onChange={(e) => onChangeItemNotes(e.target.value)}
              placeholder="Catatan tambahan mutasi…"
              className="input w-full py-2.5 text-sm"
            />
          </section>
        </div>
      </FullScreenSheet>

      <MobileUnitPickerSheet
        isOpen={showUnitPicker}
        onClose={() => setShowUnitPicker(false)}
        units={activeUnits}
        excludeUnitName={selectedEmp?.unit_name}
        selectedUnitId={selectedTargetUnit?.id}
        mode={mode}
        horizon={horizon}
        scheme={scheme}
        onSelect={(unit) => onSelectTargetUnit(unit)}
      />

      <MobileStagedQueueSheet
        isOpen={showQueueSheet}
        onClose={() => setShowQueueSheet(false)}
        stagedMoves={stagedMoves}
        onRemoveMove={onRemoveStagedMove}
        onClearAll={onClearStagedMoves}
      />
    </>
  );
}
