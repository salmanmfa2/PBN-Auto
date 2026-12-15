import type { FeatureCollection, Geometry } from 'geojson';
import type {
  AbkThresholdScheme,
  HorizonMode,
  ProvinceProperties,
  StandardMode,
} from '../../../../components/insight/abkMapHelpers';
import { SimulationBeforeAfterMap } from '../../../../components/insight/SimulationBeforeAfterMap';
import type { PbnAbkUnitItem } from '../../../../types';
import type { MutationSimulationController } from '../useMutationSimulation';

interface SimulationMapAndInfoTabsProps {
  sim: MutationSimulationController;
  units: PbnAbkUnitItem[];
  provinces: FeatureCollection<Geometry, ProvinceProperties> | null;
  mode: StandardMode;
  horizon: HorizonMode;
  scheme: AbkThresholdScheme;
}

export function SimulationMapTab({
  sim,
  units,
  provinces,
  mode,
  horizon,
  scheme,
}: SimulationMapAndInfoTabsProps) {
  const { detail } = sim;
  if (!detail) return null;

  return (
    <div className="rounded-2xl border border-slate-800 bg-slate-950/60 p-4 space-y-3">
      {!detail.is_finalized ? (
        <div className="rounded-xl border border-dashed border-slate-700 py-10 px-4 text-center space-y-2">
          <p className="text-sm font-semibold text-slate-200">
            Peta Sebelum &amp; Sesudah belum diproses
          </p>
          <p className="text-xs text-slate-400">
            Untuk menjaga performa, pemrosesan peta hanya berjalan setelah Anda menekan tombol <strong>Finalisasi</strong> pada skenario ini.
          </p>
        </div>
      ) : (
        <>
          {detail.has_pending_changes && (
            <div className="rounded-xl border border-amber-500/35 bg-amber-500/10 px-3.5 py-2 text-xs text-amber-200">
              Peta menampilkan kondisi <strong>finalisasi terakhir</strong>. Klik <strong>Finalisasi</strong> untuk menerapkan perubahan draft terbaru ke peta.
            </div>
          )}
          <SimulationBeforeAfterMap
            provinces={provinces}
            units={units}
            impactedUnits={detail.impacted_units}
            mode={mode}
            horizon={horizon}
            scheme={scheme}
          />
        </>
      )}
    </div>
  );
}

export function SimulationInfoTab({ sim }: { sim: MutationSimulationController }) {
  const {
    detail,
    editName,
    setEditName,
    editDescription,
    setEditDescription,
    isSavingScenario,
    handleUpdateScenario,
    handleDeleteScenario,
  } = sim;

  if (!detail) return null;

  return (
    <div className="rounded-2xl border border-slate-800 bg-slate-950/60 p-4 space-y-4">
      <form onSubmit={(e) => void handleUpdateScenario(e)} className="space-y-3 max-w-2xl">
        <h4 className="text-xs font-bold uppercase tracking-wider text-slate-200">
          Informasi &amp; Pengaturan Skenario
        </h4>
        <div>
          <label className="mb-1 block text-[11px] font-medium text-slate-400">
            Nama Skenario
          </label>
          <input
            type="text"
            required
            value={editName}
            onChange={(e) => setEditName(e.target.value)}
            className="w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-xs text-slate-100 focus:border-sky-400 focus:outline-none"
          />
        </div>
        <div>
          <label className="mb-1 block text-[11px] font-medium text-slate-400">
            Deskripsi
          </label>
          <textarea
            rows={3}
            value={editDescription}
            onChange={(e) => setEditDescription(e.target.value)}
            placeholder="Catatan atau tujuan skenario mutasi…"
            className="w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-xs text-slate-100 placeholder:text-slate-500 focus:border-sky-400 focus:outline-none"
          />
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="submit"
            disabled={isSavingScenario || !editName.trim()}
            className="btn-primary !rounded-xl !px-4 !py-2 text-xs font-semibold disabled:opacity-50"
          >
            {isSavingScenario ? 'Menyimpan…' : 'Simpan Perubahan'}
          </button>
          <button
            type="button"
            onClick={() => void handleDeleteScenario()}
            className="rounded-xl border border-rose-500/40 bg-rose-500/10 px-4 py-2 text-xs font-semibold text-rose-200 transition hover:bg-rose-500/20"
          >
            Hapus Skenario
          </button>
        </div>
      </form>

      <div className="grid gap-2 border-t border-slate-800 pt-3 text-xs text-slate-400 sm:grid-cols-3">
        <div>
          <span className="block text-[10px] uppercase tracking-wider text-slate-500">Dibuat oleh</span>
          <span className="font-semibold text-slate-200">{detail.created_by}</span>
        </div>
        <div>
          <span className="block text-[10px] uppercase tracking-wider text-slate-500">Terakhir diubah</span>
          <span className="font-semibold text-slate-200">{detail.updated_by}</span>
        </div>
        <div>
          <span className="block text-[10px] uppercase tracking-wider text-slate-500">Finalisasi terakhir</span>
          <span className="font-semibold text-slate-200">
            {detail.finalized_by ? `${detail.finalized_by}` : 'Belum pernah'}
          </span>
        </div>
      </div>
    </div>
  );
}
