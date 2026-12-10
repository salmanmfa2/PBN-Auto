import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import * as apiClient from '../../services/api';
import type { UnitStandardItem, UnitZona } from '../../types';
import {
  classifyZona,
  UNIT_ZONA_OPTIONS,
  ZONA_BADGE_CLASSES,
  ZONA_LABELS,
  type ZonaFilter,
} from '../insight/abkMapHelpers';
import { Spinner } from '../Spinner';

interface DraftValues {
  total_standard: string;
  staff_standard: string;
  zona: UnitZona | '';
}

function toDraft(item: UnitStandardItem): DraftValues {
  return {
    total_standard: item.total_standard === null ? '' : String(item.total_standard),
    staff_standard: item.staff_standard === null ? '' : String(item.staff_standard),
    zona: item.zona ?? '',
  };
}

function parseDraftNumber(raw: string): number | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;
  const num = Number(trimmed);
  if (!Number.isInteger(num) || num < 0) {
    throw new Error(`Nilai standar tidak valid: "${raw}"`);
  }
  return num;
}

export function UnitStandardsTab({ canEdit }: { canEdit: boolean }) {
  const [units, setUnits] = useState<UnitStandardItem[]>([]);
  const [drafts, setDrafts] = useState<Record<number, DraftValues>>({});
  const [totalUnits, setTotalUnits] = useState(0);
  const [configuredUnits, setConfiguredUnits] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [isSyncing, setIsSyncing] = useState(false);
  const [isImporting, setIsImporting] = useState(false);
  const [togglingUnitId, setTogglingUnitId] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState('all');
  const [regionFilter, setRegionFilter] = useState('all');
  const [zonaFilter, setZonaFilter] = useState<ZonaFilter>('all');
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const applyResponse = useCallback((res: { units: UnitStandardItem[]; total_units?: number; configured_units?: number }) => {
    setUnits(res.units);
    setTotalUnits(res.total_units ?? res.units.length);
    setConfiguredUnits(
      res.configured_units
      ?? res.units.filter((u) => u.total_standard !== null || u.staff_standard !== null).length,
    );
    const nextDrafts: Record<number, DraftValues> = {};
    res.units.forEach((u) => {
      nextDrafts[u.id] = toDraft(u);
    });
    setDrafts(nextDrafts);
  }, []);

  const loadUnits = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const res = await apiClient.listUnitStandards();
      applyResponse(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal memuat data standar unit.');
    } finally {
      setIsLoading(false);
    }
  }, [applyResponse]);

  useEffect(() => {
    void loadUnits();
  }, [loadUnits]);

  const unitTypes = useMemo(
    () => Array.from(new Set(units.map((u) => u.unit_type).filter((v): v is string => Boolean(v)))).sort(),
    [units],
  );

  const regions = useMemo(
    () => Array.from(new Set(units.map((u) => u.region).filter((v): v is string => Boolean(v)))).sort(),
    [units],
  );

  const modifiedIds = useMemo(() => {
    const changed = new Set<number>();
    for (const unit of units) {
      const draft = drafts[unit.id];
      if (!draft) continue;
      const origTotal = unit.total_standard === null ? '' : String(unit.total_standard);
      const origStaff = unit.staff_standard === null ? '' : String(unit.staff_standard);
      const origZona = unit.zona ?? '';
      if (
        draft.total_standard.trim() !== origTotal
        || draft.staff_standard.trim() !== origStaff
        || draft.zona !== origZona
      ) {
        changed.add(unit.id);
      }
    }
    return changed;
  }, [units, drafts]);

  const filteredUnits = useMemo(() => {
    const query = search.trim().toLowerCase();
    return units.filter((unit) => {
      if (typeFilter !== 'all' && unit.unit_type !== typeFilter) return false;
      if (regionFilter !== 'all' && unit.region !== regionFilter) return false;
      if (zonaFilter !== 'all' && classifyZona(unit.zona) !== zonaFilter) return false;
      if (!query) return true;
      return [unit.unit_name, unit.kode_unit, unit.provinsi, unit.region, unit.kelas, unit.zona]
        .some((val) => val?.toLowerCase().includes(query));
    });
  }, [units, search, typeFilter, regionFilter, zonaFilter]);

  const handleSaveChanges = async () => {
    if (modifiedIds.size === 0) return;
    setError(null);
    setStatusMessage(null);
    try {
      const items = Array.from(modifiedIds).map((id) => {
        const draft = drafts[id];
        return {
          id,
          total_standard: parseDraftNumber(draft.total_standard),
          staff_standard: parseDraftNumber(draft.staff_standard),
          zona: draft.zona || null,
        };
      });
      setIsSaving(true);
      const res = await apiClient.bulkUpdateUnitStandards(items);
      applyResponse(res);
      setStatusMessage(`Berhasil menyimpan standar untuk ${items.length} unit kerja.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal menyimpan standar unit.');
    } finally {
      setIsSaving(false);
    }
  };

  const handleSyncLocations = async () => {
    setIsSyncing(true);
    setError(null);
    setStatusMessage(null);
    try {
      const res = await apiClient.syncUnitLocations();
      applyResponse(res);
      setStatusMessage('Referensi lokasi dan koordinat berhasil disinkronkan dari Referensi_lokasi.xlsx.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal menyinkronkan referensi lokasi.');
    } finally {
      setIsSyncing(false);
    }
  };

  const handleDownloadTemplate = async () => {
    setError(null);
    try {
      const blob = await apiClient.downloadUnitStandardsTemplate();
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = 'standar_abk_unit_kerja.xlsx';
      document.body.append(link);
      link.click();
      link.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 0);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal mengunduh template.');
    }
  };

  const handleImportFile = async (file: File) => {
    setIsImporting(true);
    setError(null);
    setStatusMessage(null);
    try {
      const res = await apiClient.importUnitStandardsFile(file);
      applyResponse({ units: res.units });
      setStatusMessage(
        `Impor selesai: ${res.updated_count} unit diperbarui, ${res.created_count} unit baru, ${res.skipped_rows} baris dilewati.`,
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal mengimpor file standar.');
    } finally {
      setIsImporting(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  return (
    <section className="rounded-2xl border border-slate-800 bg-slate-900/75 shadow-lg">
      <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-800 px-6 py-5">
        <div>
          <h2 className="text-lg font-bold text-slate-100">Standar Pegawai &amp; Zona Unit Kerja</h2>
          <p className="mt-1 text-xs text-slate-400">
            Atur standar total (termasuk pejabat struktural/pengawas), standar staf pelaksana/JF (Eselon ID 5, 7, 8, 9, 10), dan klasifikasi Zona Unit.
            Koordinat unit dimuat dari <code className="text-sky-300">Referensi_lokasi.xlsx</code>.
          </p>
          <div className="mt-2 flex flex-wrap items-center gap-3 text-xs text-slate-400">
            <span>Total Unit: <strong className="text-slate-200">{totalUnits}</strong></span>
            <span>·</span>
            <span>Terisi Standar: <strong className="text-emerald-300">{configuredUnits}</strong></span>
            {modifiedIds.size > 0 && (
              <>
                <span>·</span>
                <span className="text-amber-300 font-semibold">{modifiedIds.size} perubahan belum disimpan</span>
              </>
            )}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => void handleDownloadTemplate()}
            className="btn-secondary !rounded-xl !px-3 !py-2 text-xs font-semibold"
          >
            Unduh Template (.xlsx)
          </button>
          {canEdit && (
            <>
              <input
                ref={fileInputRef}
                type="file"
                accept=".xlsx,.xls,.csv"
                className="hidden"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) void handleImportFile(file);
                }}
              />
              <button
                type="button"
                disabled={isImporting}
                onClick={() => fileInputRef.current?.click()}
                className="btn-secondary !rounded-xl !px-3 !py-2 text-xs font-semibold disabled:opacity-50"
              >
                {isImporting ? 'Mengimpor…' : 'Impor Excel/CSV'}
              </button>
              <button
                type="button"
                disabled={isSyncing}
                onClick={() => void handleSyncLocations()}
                className="btn-secondary !rounded-xl !px-3 !py-2 text-xs font-semibold disabled:opacity-50"
              >
                {isSyncing ? 'Menyinkronkan…' : 'Sync Lokasi'}
              </button>
              <button
                type="button"
                disabled={modifiedIds.size === 0 || isSaving}
                onClick={() => void handleSaveChanges()}
                className="btn-primary !rounded-xl !px-4 !py-2 text-xs font-semibold disabled:opacity-50"
              >
                {isSaving ? 'Menyimpan…' : `Simpan (${modifiedIds.size})`}
              </button>
            </>
          )}
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-3 border-b border-slate-800 px-6 py-3.5">
        <input
          type="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Cari unit, kode, provinsi, kelas…"
          className="input w-64 py-1.5 text-xs"
        />
        <select
          value={typeFilter}
          onChange={(e) => setTypeFilter(e.target.value)}
          className="input w-44 py-1.5 text-xs"
          aria-label="Filter tipe unit"
        >
          <option value="all">Semua Tipe Unit</option>
          {unitTypes.map((t) => (
            <option key={t} value={t}>{t}</option>
          ))}
        </select>
        <select
          value={regionFilter}
          onChange={(e) => setRegionFilter(e.target.value)}
          className="input w-44 py-1.5 text-xs"
          aria-label="Filter region"
        >
          <option value="all">Semua Region</option>
          {regions.map((r) => (
            <option key={r} value={r}>{r}</option>
          ))}
        </select>
        <select
          value={zonaFilter}
          onChange={(e) => setZonaFilter(e.target.value as ZonaFilter)}
          className="input w-44 py-1.5 text-xs"
          aria-label="Filter zona unit"
        >
          <option value="all">Semua Zona</option>
          {UNIT_ZONA_OPTIONS.map((z) => (
            <option key={z} value={z}>{z}</option>
          ))}
          <option value="unset">{ZONA_LABELS.unset}</option>
        </select>
      </div>

      {error && (
        <div className="px-6 pt-3">
          <p className="rounded-xl border border-rose-700/50 bg-rose-900/20 px-4 py-2.5 text-xs text-rose-200" role="alert">
            {error}
          </p>
        </div>
      )}
      {statusMessage && (
        <div className="px-6 pt-3">
          <p className="rounded-xl border border-emerald-700/50 bg-emerald-900/20 px-4 py-2.5 text-xs text-emerald-200">
            {statusMessage}
          </p>
        </div>
      )}

      {isLoading ? (
        <div className="flex justify-center py-12">
          <Spinner size="md" label="Memuat standar unit kerja…" />
        </div>
      ) : (
        <div className="max-h-[62vh] overflow-auto">
          <table className="w-full min-w-[900px] border-collapse text-left text-xs">
            <thead className="sticky top-0 z-10 bg-slate-950 text-[11px] uppercase tracking-wider text-slate-400">
              <tr>
                <th className="border-b border-slate-800 px-4 py-3 font-semibold">Kode</th>
                <th className="border-b border-slate-800 px-4 py-3 font-semibold">Unit Kerja</th>
                <th className="border-b border-slate-800 px-4 py-3 font-semibold">Tipe / Kelas</th>
                <th className="border-b border-slate-800 px-4 py-3 font-semibold">Provinsi / Region</th>
                <th className="border-b border-slate-800 px-4 py-3 font-semibold">Koordinat</th>
                <th className="border-b border-slate-800 px-4 py-3 font-semibold">Total Standard</th>
                <th className="border-b border-slate-800 px-4 py-3 font-semibold">Staff Standard (Es. 5,7,8,9,10)</th>
                <th className="border-b border-slate-800 px-4 py-3 font-semibold">Zona</th>
                <th className="border-b border-slate-800 px-4 py-3 font-semibold">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/70">
              {filteredUnits.map((unit) => {
                const draft = drafts[unit.id] ?? toDraft(unit);
                const isModified = modifiedIds.has(unit.id);
                return (
                  <tr
                    key={unit.id}
                    className={`transition-colors hover:bg-slate-800/40 ${isModified ? 'bg-amber-500/5' : ''}`}
                  >
                    <td className="px-4 py-2.5 font-mono text-slate-400">{unit.kode_unit ?? '—'}</td>
                    <td className="px-4 py-2.5 font-medium text-slate-100">{unit.unit_name}</td>
                    <td className="px-4 py-2.5 text-slate-300">
                      {unit.unit_type ?? '—'} {unit.kelas && unit.kelas !== unit.unit_type ? `(${unit.kelas})` : ''}
                    </td>
                    <td className="px-4 py-2.5 text-slate-300">
                      {unit.provinsi ?? '—'}{unit.region ? ` · ${unit.region}` : ''}
                    </td>
                    <td className="px-4 py-2.5 font-mono text-[11px] text-slate-400">
                      {unit.latitude !== null && unit.longitude !== null
                        ? `${unit.latitude.toFixed(3)}, ${unit.longitude.toFixed(3)}`
                        : '—'}
                    </td>
                    <td className="px-4 py-2">
                      <input
                        type="number"
                        min={0}
                        disabled={!canEdit}
                        value={draft.total_standard}
                        placeholder="—"
                        onChange={(e) => setDrafts((prev) => ({
                          ...prev,
                          [unit.id]: { ...draft, total_standard: e.target.value },
                        }))}
                        className="input w-24 py-1 text-xs font-mono disabled:opacity-60"
                        aria-label={`Total standard ${unit.unit_name}`}
                      />
                    </td>
                    <td className="px-4 py-2">
                      <input
                        type="number"
                        min={0}
                        disabled={!canEdit}
                        value={draft.staff_standard}
                        placeholder="—"
                        onChange={(e) => setDrafts((prev) => ({
                          ...prev,
                          [unit.id]: { ...draft, staff_standard: e.target.value },
                        }))}
                        className="input w-24 py-1 text-xs font-mono disabled:opacity-60"
                        aria-label={`Staff standard ${unit.unit_name}`}
                      />
                    </td>
                    <td className="px-4 py-2">
                      {canEdit ? (
                        <select
                          value={draft.zona}
                          onChange={(e) => setDrafts((prev) => ({
                            ...prev,
                            [unit.id]: { ...draft, zona: e.target.value as UnitZona | '' },
                          }))}
                          className="input w-32 py-1 text-xs"
                          aria-label={`Zona ${unit.unit_name}`}
                        >
                          <option value="">—</option>
                          {UNIT_ZONA_OPTIONS.map((z) => (
                            <option key={z} value={z}>{z}</option>
                          ))}
                        </select>
                      ) : (
                        <span
                          className={`inline-flex rounded-full border px-2 py-0.5 text-[11px] font-semibold ${
                            ZONA_BADGE_CLASSES[classifyZona(unit.zona)]
                          }`}
                        >
                          {ZONA_LABELS[classifyZona(unit.zona)]}
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-2">
                      {canEdit ? (
                        <button
                          type="button"
                          disabled={togglingUnitId === unit.id}
                          onClick={() => {
                            const nextActive = unit.is_active === false;
                            setTogglingUnitId(unit.id);
                            setError(null);
                            void apiClient.setUnitStandardActive(unit.id, nextActive)
                              .then((updated) => {
                                setUnits((prev) => prev.map((u) => (u.id === unit.id ? { ...u, is_active: updated.is_active } : u)));
                              })
                              .catch((err) => {
                                setError(err instanceof Error ? err.message : 'Gagal mengubah status unit.');
                              })
                              .finally(() => setTogglingUnitId(null));
                          }}
                          className={`rounded-lg border px-2.5 py-1 text-[11px] font-semibold transition disabled:opacity-50 ${
                            unit.is_active === false
                              ? 'border-slate-700 bg-slate-800/80 text-slate-300 hover:border-emerald-500/40 hover:text-emerald-200'
                              : 'border-emerald-500/40 bg-emerald-500/15 text-emerald-200 hover:border-rose-500/40 hover:bg-rose-500/15 hover:text-rose-200'
                          }`}
                        >
                          {togglingUnitId === unit.id ? '…' : unit.is_active === false ? 'Nonaktif' : 'Aktif'}
                        </button>
                      ) : (
                        <span className={`inline-flex rounded-lg px-2 py-0.5 text-[11px] font-semibold ${
                          unit.is_active === false ? 'bg-slate-800 text-slate-400' : 'bg-emerald-500/15 text-emerald-300'
                        }`}>
                          {unit.is_active === false ? 'Nonaktif' : 'Aktif'}
                        </span>
                      )}
                    </td>
                  </tr>
                );
              })}
              {filteredUnits.length === 0 && (
                <tr>
                  <td colSpan={9} className="px-4 py-10 text-center text-slate-500">
                    Tidak ada unit kerja yang cocok dengan filter.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
