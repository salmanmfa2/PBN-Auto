import type { PbnAbkMapResponse } from '../../../../types';
import type {
  HorizonMode,
  StandardMode,
  ThresholdScheme,
} from '../../../../components/insight/abkMapHelpers';

interface AbkMapHeaderProps {
  data: PbnAbkMapResponse | null;
  isZonaMode: boolean;
  canSimulateMutation: boolean;
  canManageStandards: boolean;
  showSimulation: boolean;
  onToggleSimulation: () => void;
  onOpenStandards?: () => void;
  mode: StandardMode;
  onChangeMode: (mode: StandardMode) => void;
  horizon: HorizonMode;
  onChangeHorizon: (horizon: HorizonMode) => void;
  scheme: ThresholdScheme;
  onChangeScheme: (scheme: ThresholdScheme) => void;
}

export function AbkMapHeader({
  data,
  isZonaMode,
  canSimulateMutation,
  canManageStandards,
  showSimulation,
  onToggleSimulation,
  onOpenStandards,
  mode,
  onChangeMode,
  horizon,
  onChangeHorizon,
  scheme,
  onChangeScheme,
}: AbkMapHeaderProps) {
  return (
    <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
      <div>
        <h2 className="text-sm font-bold text-slate-100">
          {isZonaMode
            ? 'Peta Klasifikasi Zona Unit Kerja'
            : 'Peta Pemenuhan Standar Pegawai (Bezetting vs ABK)'}
        </h2>
        <p className="mt-0.5 text-xs text-slate-400">
          {isZonaMode
            ? `Klasifikasi Zona Unit 38 provinsi Indonesia (${data?.units.filter((u) => u.is_active !== false && Boolean(u.zona)).length ?? 0} unit memiliki Zona)`
            : `Pemetaan geografis 38 provinsi Indonesia (${data?.summary.configured_total_units ?? 0} unit total · ${data?.summary.configured_staff_units ?? 0} unit staf terisi)`}
        </p>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        {canSimulateMutation && (
          <button
            type="button"
            aria-pressed={showSimulation}
            onClick={onToggleSimulation}
            className={`rounded-xl border px-3 py-2 text-xs font-semibold transition ${
              showSimulation
                ? 'border-sky-400 bg-sky-500 text-white shadow-sm'
                : 'border-sky-500/40 bg-sky-500/15 text-sky-200 hover:bg-sky-500/25'
            }`}
          >
            {showSimulation ? 'Tutup Simulasi Mutasi' : 'Simulasi Mutasi'}
          </button>
        )}
        {canManageStandards && onOpenStandards && (
          <button
            type="button"
            onClick={onOpenStandards}
            className="btn-primary !rounded-xl !px-3 !py-2 text-xs font-semibold"
          >
            Kelola Standar Unit
          </button>
        )}
        <div className="inline-flex rounded-xl border border-slate-700 bg-slate-950/60 p-0.5">
          <button
            type="button"
            onClick={() => onChangeMode('total')}
            className={`rounded-lg px-2.5 py-1 text-xs font-semibold transition ${
              mode === 'total' ? 'bg-sky-500 text-white' : 'text-slate-300 hover:text-white'
            }`}
          >
            Total Standar
          </button>
          <button
            type="button"
            onClick={() => onChangeMode('staff')}
            className={`rounded-lg px-2.5 py-1 text-xs font-semibold transition ${
              mode === 'staff' ? 'bg-sky-500 text-white' : 'text-slate-300 hover:text-white'
            }`}
          >
            Staf (Es. 5,7,8,9,10)
          </button>
        </div>

        <div className="inline-flex rounded-xl border border-slate-700 bg-slate-950/60 p-0.5">
          <button
            type="button"
            onClick={() => onChangeHorizon('current')}
            className={`rounded-lg px-2.5 py-1 text-xs font-semibold transition ${
              horizon === 'current' ? 'bg-emerald-500 text-slate-950' : 'text-slate-300 hover:text-white'
            }`}
          >
            Saat Ini
          </button>
          <button
            type="button"
            onClick={() => onChangeHorizon('post_1y')}
            className={`rounded-lg px-2.5 py-1 text-xs font-semibold transition ${
              horizon === 'post_1y' ? 'bg-amber-500 text-slate-950' : 'text-slate-300 hover:text-white'
            }`}
          >
            Proyeksi -1 Th Pensiun
          </button>
        </div>

        <div className="inline-flex rounded-xl border border-slate-700 bg-slate-950/60 p-0.5" role="group" aria-label="Skema standar ABK">
          <button
            type="button"
            aria-pressed={scheme === 'ideal_range'}
            onClick={() => onChangeScheme('ideal_range')}
            className={`rounded-lg px-2.5 py-1 text-xs font-semibold transition ${
              scheme === 'ideal_range' ? 'bg-sky-500 text-white' : 'text-slate-300 hover:text-white'
            }`}
          >
            Ideal (75–125%)
          </button>
          <button
            type="button"
            aria-pressed={scheme === 'exact'}
            onClick={() => onChangeScheme('exact')}
            className={`rounded-lg px-2.5 py-1 text-xs font-semibold transition ${
              scheme === 'exact' ? 'bg-sky-500 text-white' : 'text-slate-300 hover:text-white'
            }`}
          >
            Tepat Standar (100%)
          </button>
          <button
            type="button"
            aria-pressed={scheme === 'zona'}
            onClick={() => onChangeScheme('zona')}
            className={`rounded-lg px-2.5 py-1 text-xs font-semibold transition ${
              scheme === 'zona' ? 'bg-sky-500 text-white' : 'text-slate-300 hover:text-white'
            }`}
          >
            Zona Unit
          </button>
        </div>
      </div>
    </div>
  );
}
