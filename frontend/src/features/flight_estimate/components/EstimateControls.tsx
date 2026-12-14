import type { FlightApiQuota, FlightEstimateUnitItem, TripDirection } from '../types';
import { UnitSearchSelect } from './UnitSearchSelect';

interface EstimateControlsProps {
  units: FlightEstimateUnitItem[];
  quota: FlightApiQuota | null;
  originKey: string;
  destKey: string;
  tripDirection: TripDirection;
  pax: number;
  targetDate: string;
  isLoadingUnits: boolean;
  isCalculating: boolean;
  isCustomFormula: boolean;
  showFormulaPanel: boolean;
  onToggleFormulaPanel: () => void;
  onChangeOrigin: (key: string) => void;
  onChangeDest: (key: string) => void;
  onSwap: () => void;
  onChangeDirection: (dir: TripDirection) => void;
  onChangePax: (pax: number) => void;
  onChangeDate: (date: string) => void;
  onCalculate: () => void;
}

export function EstimateControls({
  units,
  quota,
  originKey,
  destKey,
  tripDirection,
  pax,
  targetDate,
  isLoadingUnits,
  isCalculating,
  isCustomFormula,
  showFormulaPanel,
  onToggleFormulaPanel,
  onChangeOrigin,
  onChangeDest,
  onSwap,
  onChangeDirection,
  onChangePax,
  onChangeDate,
  onCalculate,
}: EstimateControlsProps) {
  return (
    <section className="ih-panel rounded-2xl border border-slate-800 bg-slate-900/75 p-4 sm:p-5">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-base font-bold text-slate-100">
            Simulasi Estimasi Biaya Mutasi (Unit ke Unit)
          </h2>
          <p className="mt-0.5 text-xs text-slate-400">
            Cache rute &amp; riwayat sesi tersimpan otomatis; kuota API hanya dipakai saat rute baru atau refresh manual.
          </p>
        </div>

        {quota && (
          <div className="inline-flex items-center gap-2 rounded-full border border-slate-700 bg-slate-950/70 px-3 py-1 text-[11px] text-slate-300">
            <span
              className={`size-2 rounded-full ${
                quota.api_configured && quota.calls_remaining > 0 ? 'bg-emerald-400' : 'bg-amber-400'
              }`}
            />
            <span>
              Kuota Live {quota.year_month}:{' '}
              <strong className="font-mono text-slate-100">
                {quota.calls_remaining}/{quota.monthly_limit}
              </strong>{' '}
              sisa
            </span>
          </div>
        )}
      </div>

      {/* Unit pickers + Swap */}
      <div className="grid items-end gap-3 lg:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)]">
        <UnitSearchSelect
          id="flight-origin-unit"
          label="Unit Kerja Asal"
          units={units}
          value={originKey}
          excludeKey={destKey}
          disabled={isLoadingUnits}
          onChange={onChangeOrigin}
        />

        <div className="flex justify-center pb-1">
          <button
            type="button"
            onClick={onSwap}
            disabled={isLoadingUnits || !originKey || !destKey}
            aria-label="Tukar unit asal dan tujuan"
            title="Tukar unit asal dan tujuan"
            className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-slate-700 bg-slate-950/80 text-slate-200 transition hover:border-sky-500/50 hover:bg-slate-800 hover:text-sky-300 disabled:opacity-40"
          >
            <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className="size-4">
              <path d="m7 16-4-4 4-4" />
              <path d="M3 12h14" />
              <path d="m17 8 4 4-4 4" />
              <path d="M21 12H7" />
            </svg>
          </button>
        </div>

        <UnitSearchSelect
          id="flight-dest-unit"
          label="Unit Kerja Tujuan"
          units={units}
          value={destKey}
          excludeKey={originKey}
          disabled={isLoadingUnits}
          onChange={onChangeDest}
        />
      </div>

      {/* Parameters & Submit */}
      <div className="mt-4 flex flex-wrap items-end justify-between gap-3 border-t border-slate-800 pt-4">
        <div className="flex flex-wrap items-end gap-4">
          <div>
            <span className="block text-[11px] font-bold uppercase tracking-wider text-slate-400">
              Arah Perjalanan
            </span>
            <div className="mt-1.5 inline-flex rounded-xl border border-slate-700 bg-slate-950/80 p-0.5 text-xs">
              <button
                type="button"
                aria-pressed={tripDirection === 'one_way'}
                onClick={() => onChangeDirection('one_way')}
                className={`rounded-lg px-3 py-1.5 font-semibold transition ${
                  tripDirection === 'one_way'
                    ? 'bg-sky-500 text-white'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                1 Arah (Sekali Jalan)
              </button>
              <button
                type="button"
                aria-pressed={tripDirection === 'two_way'}
                onClick={() => onChangeDirection('two_way')}
                className={`rounded-lg px-3 py-1.5 font-semibold transition ${
                  tripDirection === 'two_way'
                    ? 'bg-sky-500 text-white'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                2 Arah (PP = 2×)
              </button>
            </div>
          </div>

          <div>
            <span className="block text-[11px] font-bold uppercase tracking-wider text-slate-400">
              Jumlah Orang (Pax)
            </span>
            <div className="mt-1.5 inline-flex items-center rounded-xl border border-slate-700 bg-slate-950/80">
              <button
                type="button"
                aria-label="Kurangi jumlah orang"
                onClick={() => onChangePax(Math.max(1, pax - 1))}
                disabled={pax <= 1}
                className="px-2.5 py-1.5 text-sm font-bold text-slate-300 hover:text-white disabled:opacity-35"
              >
                −
              </button>
              <span data-testid="pax-value" className="min-w-[3.2rem] px-2 text-center font-mono text-xs font-bold text-slate-100">
                {pax} org
              </span>
              <button
                type="button"
                aria-label="Tambah jumlah orang"
                onClick={() => onChangePax(Math.min(6, pax + 1))}
                disabled={pax >= 6}
                className="px-2.5 py-1.5 text-sm font-bold text-slate-300 hover:text-white disabled:opacity-35"
              >
                +
              </button>
            </div>
          </div>

          <div>
            <label htmlFor="flight-target-date" className="block text-[11px] font-bold uppercase tracking-wider text-slate-400">
              Tanggal Referensi
            </label>
            <input
              id="flight-target-date"
              type="date"
              value={targetDate}
              onChange={(event) => onChangeDate(event.target.value)}
              className="mt-1.5 rounded-xl border border-slate-700 bg-slate-950/80 px-3 py-1.5 text-xs text-slate-100 focus:border-sky-500 focus:outline-none"
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            aria-expanded={showFormulaPanel}
            onClick={onToggleFormulaPanel}
            className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-2.5 text-xs font-semibold transition ${
              showFormulaPanel || isCustomFormula
                ? 'border-sky-500/50 bg-sky-500/15 text-sky-200'
                : 'border-slate-700 bg-slate-950/80 text-slate-300 hover:bg-slate-800'
            }`}
          >
            <span>Formula Darat &amp; SBM</span>
            {isCustomFormula && (
              <span className="rounded-full bg-sky-500/30 px-1.5 py-0.5 text-[10px] font-bold text-sky-100">
                Kustom
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={onCalculate}
            disabled={isLoadingUnits || isCalculating || !originKey || !destKey}
            className="inline-flex items-center gap-2 rounded-xl bg-sky-500 px-5 py-2.5 text-xs font-bold text-white shadow-sm transition hover:bg-sky-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-300 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {isCalculating ? 'Menghitung…' : 'Hitung Estimasi'}
          </button>
        </div>
      </div>
    </section>
  );
}
