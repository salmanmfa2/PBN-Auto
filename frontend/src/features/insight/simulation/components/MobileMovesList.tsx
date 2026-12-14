import { useMemo, useState } from 'react';
import type {
  AbkThresholdScheme,
  HorizonMode,
  StandardMode,
} from '../../../../components/insight/abkMapHelpers';
import { ResponsiveDataView } from '../../../../components/mobile/ResponsiveDataView';
import type {
  AbkMutationSimulationDetailResponse,
  AbkMutationSimulationItem,
  PbnAbkUnitItem,
} from '../../../../types';
import { MobileUnitPickerSheet } from './MobileUnitPickerSheet';

interface MobileMovesListProps {
  detail: AbkMutationSimulationDetailResponse;
  isLoadingDetail: boolean;
  removingItemId: number | null;
  updatingItemId: number | null;
  activeUnits: PbnAbkUnitItem[];
  mode: StandardMode;
  horizon: HorizonMode;
  scheme: AbkThresholdScheme;
  onRemoveItem: (itemId: number) => void;
  onReassignTarget: (item: AbkMutationSimulationItem, targetUnit: PbnAbkUnitItem) => void;
}

export function MobileMovesList({
  detail,
  isLoadingDetail,
  removingItemId,
  updatingItemId,
  activeUnits,
  mode,
  horizon,
  scheme,
  onRemoveItem,
  onReassignTarget,
}: MobileMovesListProps) {
  const [viewMode, setViewMode] = useState<'cards' | 'table'>('cards');
  const [search, setSearch] = useState('');
  const [onlyWarnings, setOnlyWarnings] = useState(false);
  const [editingItem, setEditingItem] = useState<AbkMutationSimulationItem | null>(null);

  const filteredItems = useMemo(() => {
    const q = search.trim().toLowerCase();
    return detail.items.filter((item) => {
      if (onlyWarnings && item.found_in_source && !item.is_same_unit) return false;
      if (!q) return true;
      return [item.employee_name, item.nip, item.source_unit_name, item.target_unit_name, item.notes]
        .some((field) => field?.toLowerCase().includes(q));
    });
  }, [detail.items, search, onlyWarnings]);

  const warningCount = useMemo(
    () => detail.items.filter((i) => !i.found_in_source || i.is_same_unit).length,
    [detail.items],
  );

  if (isLoadingDetail) {
    return <p className="py-10 text-center text-xs text-slate-400">Memuat daftar mutasi…</p>;
  }
  if (detail.items.length === 0) {
    return (
      <div className="rounded-2xl border border-dashed border-slate-800 bg-slate-950/50 px-4 py-10 text-center text-xs text-slate-400">
        Belum ada pegawai dalam skenario ini. Ketuk <strong>+ Tambah Mutasi</strong> atau <strong>Excel</strong> di bilah bawah.
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <div className="flex flex-col gap-2">
        <input
          type="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Cari pegawai, NIP, unit asal/tujuan…"
          aria-label="Cari dalam daftar mutasi"
          className="input w-full py-2 text-xs"
        />
        {warningCount > 0 && (
          <button
            type="button"
            aria-pressed={onlyWarnings}
            onClick={() => setOnlyWarnings((v) => !v)}
            className={`w-fit rounded-xl border px-3 py-1.5 text-[11px] font-semibold transition ${
              onlyWarnings
                ? 'border-amber-400 bg-amber-500/20 text-amber-200'
                : 'border-amber-500/35 bg-amber-500/10 text-amber-300'
            }`}
          >
            Perlu Perhatian ({warningCount})
          </button>
        )}
      </div>

      <ResponsiveDataView
        mode={viewMode}
        onChangeMode={setViewMode}
        countLabel={`${filteredItems.length} mutasi`}
        cardContent={(
          <div className="space-y-2.5">
            {filteredItems.map((item) => (
              <article
                key={item.id}
                className="mobile-card space-y-2.5 rounded-2xl border border-slate-800 bg-slate-900/75 p-3.5 text-xs"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="font-bold text-slate-100">{item.employee_name}</p>
                    <p className="font-mono text-[11px] text-slate-400">{item.nip}</p>
                  </div>
                  <div className="flex flex-wrap justify-end gap-1">
                    {item.eselon_label && (
                      <span className="mobile-pill rounded bg-slate-800 px-1.5 py-0.5 text-[10px] text-slate-300">
                        {item.eselon_label}
                      </span>
                    )}
                    {item.is_staff && (
                      <span className="rounded bg-sky-500/15 px-1.5 py-0.5 text-[10px] text-sky-300">
                        Staf
                      </span>
                    )}
                    {item.is_retiring_1y && (
                      <span className="rounded bg-amber-500/15 px-1.5 py-0.5 text-[10px] text-amber-300">
                        Pensiun &lt;1 th
                      </span>
                    )}
                    {!item.found_in_source && (
                      <span className="rounded bg-rose-500/15 px-1.5 py-0.5 text-[10px] text-rose-300">
                        Tidak di DB
                      </span>
                    )}
                    {item.is_same_unit && (
                      <span className="rounded bg-amber-500/15 px-1.5 py-0.5 text-[10px] text-amber-300">
                        Unit sama
                      </span>
                    )}
                  </div>
                </div>

                <div className="mobile-subcard rounded-xl border border-slate-800/80 bg-slate-950/60 p-2.5 text-[11px]">
                  <p className="text-slate-400">
                    Dari: <span className="text-slate-200">{item.source_unit_name || '—'}</span>
                  </p>
                  <p className="mt-1 font-semibold text-sky-300">
                    Ke → {item.target_unit_name}
                  </p>
                </div>

                {item.notes && (
                  <p className="text-[11px] text-slate-400">Catatan: {item.notes}</p>
                )}

                <div className="flex items-center justify-end gap-2 border-t border-slate-800/70 pt-2">
                  <button
                    type="button"
                    disabled={updatingItemId === item.id}
                    onClick={() => setEditingItem(item)}
                    className="min-h-[38px] rounded-xl border border-sky-500/40 bg-sky-500/15 px-3 py-1.5 text-[11px] font-semibold text-sky-200 disabled:opacity-50"
                  >
                    {updatingItemId === item.id ? 'Menyimpan…' : 'Ubah Tujuan'}
                  </button>
                  <button
                    type="button"
                    disabled={removingItemId === item.id}
                    onClick={() => onRemoveItem(item.id)}
                    className="min-h-[38px] rounded-xl border border-rose-500/40 bg-rose-500/10 px-3 py-1.5 text-[11px] font-semibold text-rose-200 disabled:opacity-50"
                  >
                    {removingItemId === item.id ? 'Menghapus…' : 'Hapus'}
                  </button>
                </div>
              </article>
            ))}
          </div>
        )}
        tableContent={(
          <div className="overflow-x-auto rounded-xl border border-slate-800">
            <table className="w-full min-w-[700px] text-left text-xs">
              <thead className="border-b border-slate-800 bg-slate-900/90 text-[11px] uppercase tracking-wider text-slate-400">
                <tr>
                  <th className="px-3 py-2">Pegawai</th>
                  <th className="px-3 py-2">Unit Asal</th>
                  <th className="px-3 py-2">Unit Tujuan</th>
                  <th className="px-3 py-2 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/80">
                {filteredItems.map((item) => (
                  <tr key={item.id}>
                    <td className="px-3 py-2">
                      <div className="font-semibold text-slate-100">{item.employee_name}</div>
                      <div className="font-mono text-[11px] text-slate-400">{item.nip}</div>
                    </td>
                    <td className="px-3 py-2 text-slate-300">{item.source_unit_name || '—'}</td>
                    <td className="px-3 py-2 font-medium text-sky-200">{item.target_unit_name}</td>
                    <td className="px-3 py-2 text-right">
                      <button
                        type="button"
                        disabled={removingItemId === item.id}
                        onClick={() => onRemoveItem(item.id)}
                        className="rounded-lg border border-rose-500/40 bg-rose-500/10 px-2.5 py-1 text-[11px] font-semibold text-rose-200"
                      >
                        Hapus
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      />

      <MobileUnitPickerSheet
        isOpen={Boolean(editingItem)}
        onClose={() => setEditingItem(null)}
        title={editingItem ? `Ubah Tujuan: ${editingItem.employee_name}` : 'Ubah Unit Tujuan'}
        units={activeUnits}
        excludeUnitName={editingItem?.source_unit_name}
        selectedUnitId={editingItem?.target_unit_id}
        mode={mode}
        horizon={horizon}
        scheme={scheme}
        onSelect={(unit) => {
          if (editingItem) {
            onReassignTarget(editingItem, unit);
          }
          setEditingItem(null);
        }}
      />
    </div>
  );
}
