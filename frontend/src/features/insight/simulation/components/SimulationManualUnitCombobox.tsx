import type { MutationSimulationController } from '../useMutationSimulation';

interface SimulationManualUnitComboboxProps {
  sim: MutationSimulationController;
}

export function SimulationManualUnitCombobox({
  sim,
}: SimulationManualUnitComboboxProps) {
  const {
    unitQuery,
    setUnitQuery,
    isUnitDropdownOpen,
    setIsUnitDropdownOpen,
    selectedTargetUnit,
    setSelectedTargetUnit,
    filteredTargetUnits,
  } = sim;

  return (
    <div className="relative">
      <label
        htmlFor="sim-target-unit-search"
        className="mb-1 block text-[11px] font-medium text-slate-400"
      >
        Unit Tujuan (Ketik untuk mencari)
      </label>
      <div className="flex gap-2">
        <input
          id="sim-target-unit-search"
          type="text"
          role="combobox"
          aria-expanded={isUnitDropdownOpen}
          aria-label="Unit Tujuan"
          value={unitQuery}
          onFocus={() => setIsUnitDropdownOpen(true)}
          onChange={(e) => {
            setUnitQuery(e.target.value);
            setSelectedTargetUnit(null);
            setIsUnitDropdownOpen(true);
          }}
          placeholder="Ketik nama unit, kode unit, atau provinsi…"
          className="flex-1 rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-slate-100 placeholder:text-slate-500 focus:border-sky-400 focus:outline-none"
        />
        {(unitQuery || selectedTargetUnit) && (
          <button
            type="button"
            onClick={() => {
              setUnitQuery('');
              setSelectedTargetUnit(null);
              setIsUnitDropdownOpen(true);
            }}
            className="rounded-lg border border-slate-700 px-2.5 py-2 text-[11px] text-slate-300 hover:bg-slate-800"
          >
            Clear
          </button>
        )}
      </div>

      {isUnitDropdownOpen && !selectedTargetUnit && (
        <div className="mt-1.5 max-h-48 overflow-auto rounded-lg border border-slate-700 bg-slate-950 divide-y divide-slate-800 shadow-xl">
          {filteredTargetUnits.length === 0 ? (
            <div className="px-3 py-2.5 text-[11px] text-slate-400">
              Unit tujuan tidak ditemukan.
            </div>
          ) : (
            filteredTargetUnits.slice(0, 60).map((u) => (
              <button
                key={u.id}
                type="button"
                onClick={() => {
                  setSelectedTargetUnit(u);
                  setUnitQuery(u.unit_name);
                  setIsUnitDropdownOpen(false);
                }}
                className="w-full px-3 py-2 text-left text-xs transition hover:bg-slate-800"
              >
                <div className="font-semibold text-slate-100">{u.unit_name}</div>
                <div className="text-[11px] text-slate-400">
                  {[u.kode_unit, u.kelas || u.unit_type, u.provinsi].filter(Boolean).join(' · ') || '—'}
                </div>
              </button>
            ))
          )}
        </div>
      )}
    </div>
  );
}
