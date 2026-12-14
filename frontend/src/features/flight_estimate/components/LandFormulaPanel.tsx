import { useState } from 'react';
import type { LandFormulaConfig } from '../types';
import { DEFAULT_LAND_FORMULA } from '../utils/formatters';

interface LandFormulaPanelProps {
  formula: LandFormulaConfig;
  hasResult: boolean;
  isCalculating: boolean;
  onApply: (next: LandFormulaConfig, recalculate: boolean) => void;
  onReset: () => void;
  onClose: () => void;
}

function parseOptionalInt(raw: string): number | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;
  const num = Number(trimmed);
  return Number.isFinite(num) && num >= 0 ? Math.round(num) : null;
}

function parseNonNegNumber(raw: string, fallback: number): number {
  const num = Number(raw);
  return Number.isFinite(num) && num >= 0 ? num : fallback;
}

export function LandFormulaPanel({
  formula,
  hasResult,
  isCalculating,
  onApply,
  onReset,
  onClose,
}: LandFormulaPanelProps) {
  const [draft, setDraft] = useState<LandFormulaConfig>(formula);

  const handleReset = () => {
    setDraft(DEFAULT_LAND_FORMULA);
    onReset();
  };

  return (
    <section className="ih-panel rounded-2xl border border-sky-500/35 bg-slate-900/90 p-4 sm:p-5">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="text-sm font-bold text-slate-100">
            Pengaturan Formula Darat &amp; Plafon SBM
          </h3>
          <p className="mt-0.5 text-xs text-slate-400">
            Atur tarif dasar, tarif per km, dan batas maksimum (Plafon SBM). Kosongkan batas maksimum jika tanpa batas.
          </p>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="rounded-lg border border-slate-700 px-2.5 py-1 text-xs font-semibold text-slate-300 hover:bg-slate-800"
        >
          Tutup
        </button>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        {/* Mobil / Feeder Darat */}
        <div className="rounded-xl border border-slate-800 bg-slate-950/75 p-3.5">
          <p className="mb-2.5 text-xs font-bold uppercase tracking-wider text-amber-300">
            Mobil &amp; Feeder Bandara
          </p>
          <div className="grid gap-2.5 sm:grid-cols-2">
            <label className="text-[11px] text-slate-300">
              Jarak Dasar (km)
              <input
                type="number"
                min={0}
                max={50}
                step={0.5}
                value={draft.car_base_km}
                onChange={(e) =>
                  setDraft((prev) => ({
                    ...prev,
                    car_base_km: parseNonNegNumber(e.target.value, prev.car_base_km),
                  }))
                }
                className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1.5 font-mono text-xs text-slate-100"
              />
            </label>
            <label className="text-[11px] text-slate-300">
              Tarif Dasar (Rp)
              <input
                type="number"
                min={0}
                step={5000}
                value={draft.car_base_idr}
                onChange={(e) =>
                  setDraft((prev) => ({
                    ...prev,
                    car_base_idr: Math.round(parseNonNegNumber(e.target.value, prev.car_base_idr)),
                  }))
                }
                className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1.5 font-mono text-xs text-slate-100"
              />
            </label>
            <label className="text-[11px] text-slate-300">
              Tarif per km Ekstra (Rp)
              <input
                type="number"
                min={0}
                step={1000}
                value={draft.car_extra_per_km_idr}
                onChange={(e) =>
                  setDraft((prev) => ({
                    ...prev,
                    car_extra_per_km_idr: Math.round(
                      parseNonNegNumber(e.target.value, prev.car_extra_per_km_idr),
                    ),
                  }))
                }
                className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1.5 font-mono text-xs text-slate-100"
              />
            </label>
            <label className="text-[11px] text-slate-300">
              Maksimum / Plafon SBM (Rp)
              <input
                type="number"
                min={0}
                step={10000}
                placeholder="Tanpa batas"
                value={draft.car_max_idr ?? ''}
                onChange={(e) =>
                  setDraft((prev) => ({ ...prev, car_max_idr: parseOptionalInt(e.target.value) }))
                }
                className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1.5 font-mono text-xs text-slate-100 placeholder:text-slate-500"
              />
            </label>
          </div>
        </div>

        {/* Kereta Api Jawa & Faktor Jalan */}
        <div className="rounded-xl border border-slate-800 bg-slate-950/75 p-3.5">
          <p className="mb-2.5 text-xs font-bold uppercase tracking-wider text-emerald-300">
            Kereta Api (Jawa) &amp; Faktor Jalan
          </p>
          <div className="grid gap-2.5 sm:grid-cols-2">
            <label className="text-[11px] text-slate-300">
              Tarif Dasar Kereta (Rp)
              <input
                type="number"
                min={0}
                step={5000}
                value={draft.train_base_idr}
                onChange={(e) =>
                  setDraft((prev) => ({
                    ...prev,
                    train_base_idr: Math.round(parseNonNegNumber(e.target.value, prev.train_base_idr)),
                  }))
                }
                className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1.5 font-mono text-xs text-slate-100"
              />
            </label>
            <label className="text-[11px] text-slate-300">
              Tarif/km Eksekutif (Rp)
              <input
                type="number"
                min={0}
                step={100}
                value={draft.train_exec_per_km_idr}
                onChange={(e) =>
                  setDraft((prev) => ({
                    ...prev,
                    train_exec_per_km_idr: Math.round(
                      parseNonNegNumber(e.target.value, prev.train_exec_per_km_idr),
                    ),
                  }))
                }
                className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1.5 font-mono text-xs text-slate-100"
              />
            </label>
            <label className="text-[11px] text-slate-300">
              Maksimum / Plafon SBM (Rp)
              <input
                type="number"
                min={0}
                step={10000}
                placeholder="Tanpa batas"
                value={draft.train_max_idr ?? ''}
                onChange={(e) =>
                  setDraft((prev) => ({ ...prev, train_max_idr: parseOptionalInt(e.target.value) }))
                }
                className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1.5 font-mono text-xs text-slate-100 placeholder:text-slate-500"
              />
            </label>
            <label className="text-[11px] text-slate-300">
              Faktor Kelok Jalan (×)
              <input
                type="number"
                min={1}
                max={2.5}
                step={0.1}
                value={draft.road_detour_factor}
                onChange={(e) =>
                  setDraft((prev) => ({
                    ...prev,
                    road_detour_factor: Math.max(
                      1,
                      Math.min(2.5, parseNonNegNumber(e.target.value, prev.road_detour_factor)),
                    ),
                  }))
                }
                className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1.5 font-mono text-xs text-slate-100"
              />
            </label>
          </div>
        </div>
      </div>

      <div className="mt-3.5 flex flex-wrap items-center justify-end gap-2">
        <button
          type="button"
          onClick={handleReset}
          className="rounded-xl border border-slate-700 px-3 py-1.5 text-xs font-semibold text-slate-300 hover:bg-slate-800"
        >
          Reset Default
        </button>
        <button
          type="button"
          disabled={isCalculating}
          onClick={() => onApply(draft, hasResult)}
          className="rounded-xl bg-sky-500 px-4 py-1.5 text-xs font-bold text-white transition hover:bg-sky-400 disabled:opacity-50"
        >
          {hasResult ? 'Terapkan & Hitung Ulang' : 'Simpan Formula'}
        </button>
      </div>
    </section>
  );
}
