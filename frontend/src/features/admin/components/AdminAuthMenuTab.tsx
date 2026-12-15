import { Spinner } from '../../../components/Spinner';
import type { MenuAccessKey, MenuAccessPolicy } from '../../../types';
import { accessLevels, menuAccessLabels } from '../utils/adminConstants';
import { accessLevelName } from '../utils/adminFormatters';

interface AdminAuthMenuTabProps {
  menuAccessDraft: MenuAccessPolicy[];
  filteredMenuPolicies: MenuAccessPolicy[];
  modifiedMenuKeys: Set<MenuAccessKey>;
  originalPolicyMap: Map<MenuAccessKey, MenuAccessPolicy>;
  menuSearch: string;
  isSavingMenuAccess: boolean;
  menuAccessError: string | null;
  onChangeMenuSearch: (value: string) => void;
  onUpdateDraft: (menuKey: MenuAccessKey, field: 'view_level' | 'edit_level', level: number) => void;
  onResetDraft: () => void;
  onSave: () => void;
}

export function AdminAuthMenuTab({
  menuAccessDraft,
  filteredMenuPolicies,
  modifiedMenuKeys,
  originalPolicyMap,
  menuSearch,
  isSavingMenuAccess,
  menuAccessError,
  onChangeMenuSearch,
  onUpdateDraft,
  onResetDraft,
  onSave,
}: AdminAuthMenuTabProps) {
  return (
    <section className="admin-card card overflow-hidden">
      <div className="space-y-3 border-b border-slate-700/80 px-6 py-5">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-base font-semibold">Set Auth Menu</h2>
              <span className="rounded-full border border-amber-500/40 bg-amber-500/15 px-2.5 py-0.5 text-[11px] font-semibold text-amber-300">
                God User Only
              </span>
            </div>
            <p className="mt-1 text-xs text-slate-400">
              Atur level minimum untuk melihat (View) dan mengubah (Edit) setiap menu aplikasi. God User selalu memiliki akses penuh.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {modifiedMenuKeys.size > 0 && (
              <button
                type="button"
                onClick={onResetDraft}
                disabled={isSavingMenuAccess}
                className="btn-secondary text-xs disabled:opacity-50"
              >
                Reset Perubahan ({modifiedMenuKeys.size})
              </button>
            )}
            <button
              type="button"
              onClick={onSave}
              disabled={
                isSavingMenuAccess
                || modifiedMenuKeys.size === 0
                || menuAccessDraft.length !== Object.keys(menuAccessLabels).length
              }
              className="btn-primary text-xs disabled:cursor-not-allowed disabled:opacity-50"
            >
              {isSavingMenuAccess
                ? <Spinner size="sm" label="Menyimpan…" />
                : modifiedMenuKeys.size > 0
                  ? `Simpan ${modifiedMenuKeys.size} Perubahan`
                  : 'Simpan Pengaturan'}
            </button>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          <input
            type="search"
            value={menuSearch}
            onChange={(event) => onChangeMenuSearch(event.target.value)}
            placeholder="Cari nama menu atau key..."
            aria-label="Cari nama menu atau key"
            className="input w-full sm:w-72"
          />
          {modifiedMenuKeys.size > 0 && (
            <span className="text-xs font-medium text-amber-300">
              {modifiedMenuKeys.size} kebijakan menu memiliki perubahan belum disimpan.
            </span>
          )}
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full min-w-[640px] text-left text-sm">
          <thead className="admin-table-head bg-slate-900/70 text-xs uppercase tracking-wider text-slate-400">
            <tr>
              <th className="px-6 py-3">Menu</th>
              <th className="px-4 py-3">Minimum View</th>
              <th className="px-4 py-3">Minimum Edit</th>
              <th className="px-6 py-3 text-right">Status Kebijakan</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-800">
            {filteredMenuPolicies.map((policy) => {
              const editMinimum = Math.max(policy.view_level);
              const isModified = modifiedMenuKeys.has(policy.menu_key);
              const original = originalPolicyMap.get(policy.menu_key);

              return (
                <tr key={policy.menu_key} className={`transition-colors ${isModified ? 'bg-amber-500/10' : 'hover:bg-slate-800/30'}`}>
                  <th className="px-6 py-3.5 font-medium text-slate-200">
                    <p>{menuAccessLabels[policy.menu_key]}</p>
                    <p className="font-mono text-[11px] font-normal text-slate-400">{policy.menu_key}</p>
                  </th>
                  <td className="px-4 py-3.5">
                    <select
                      aria-label={`${menuAccessLabels[policy.menu_key]} minimum View`}
                      className="input min-w-40"
                      value={policy.view_level}
                      onChange={(event) => onUpdateDraft(policy.menu_key, 'view_level', Number(event.target.value))}
                    >
                      {accessLevels.map((level) => (
                        <option key={level.value} value={level.value}>{level.label}</option>
                      ))}
                    </select>
                  </td>
                  <td className="px-4 py-3.5">
                    <select
                      aria-label={`${menuAccessLabels[policy.menu_key]} minimum Edit`}
                      className="input min-w-40"
                      value={policy.edit_level}
                      onChange={(event) => onUpdateDraft(policy.menu_key, 'edit_level', Number(event.target.value))}
                    >
                      {accessLevels
                        .filter((level) => level.value >= editMinimum)
                        .map((level) => (
                          <option key={level.value} value={level.value}>{level.label}</option>
                        ))}
                    </select>
                  </td>
                  <td className="px-6 py-3.5 text-right text-xs">
                    {isModified && original ? (
                      <div className="inline-flex flex-col items-end">
                        <span className="rounded-full border border-amber-500/40 bg-amber-500/15 px-2.5 py-0.5 font-semibold text-amber-300">
                          Diubah
                        </span>
                        <span className="mt-1 text-[11px] text-slate-400">
                          Semula: V:{accessLevelName(original.view_level)} / E:{accessLevelName(original.edit_level)}
                        </span>
                      </div>
                    ) : (
                      <span className="text-slate-500">Tersimpan</span>
                    )}
                  </td>
                </tr>
              );
            })}
            {filteredMenuPolicies.length === 0 && (
              <tr>
                <td colSpan={4} className="px-6 py-10 text-center text-slate-400">
                  Tidak ada menu yang cocok dengan pencarian Anda.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {menuAccessError && (
        <div className="px-6 pb-5 pt-3">
          <p className="rounded-xl border border-rose-700/50 bg-rose-900/20 px-4 py-2.5 text-sm text-rose-200" role="alert">
            {menuAccessError}
          </p>
        </div>
      )}
    </section>
  );
}
