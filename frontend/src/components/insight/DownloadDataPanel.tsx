import { useEffect, useMemo, useRef, useState } from 'react';
import * as apiClient from '../../services/api';
import type { PbnDashboardFilters, PbnDownloadColumnGroup, PbnDownloadColumnOption, PbnDownloadFormat } from '../../types';

interface DownloadDataPanelProps {
  filters: PbnDashboardFilters;
}

const GROUP_META: Array<{ id: PbnDownloadColumnGroup; title: string; subtitle: string }> = [
  { id: 'source', title: 'Kolom Utama (fetch_pbnopen)', subtitle: 'Aktif secara default. Pilih kolom dataset utama yang ingin disertakan.' },
  { id: 'location', title: 'Referensi Lokasi & Standar Unit (ref_abk_unit)', subtitle: 'Opsional. Bergabung melalui Unit Kerja: tipe unit, kelas, provinsi, koordinat, dan standar ABK.' },
  { id: 'ref_keys', title: 'Kunci Referensi Tabel (ref_*)', subtitle: 'Opsional. ID kunci dari tabel referensi pangkat, eselon, pendidikan, unit kerja, dan rumpun.' },
];

export function DownloadDataPanel({ filters }: DownloadDataPanelProps) {
  const [columns, setColumns] = useState<PbnDownloadColumnOption[]>([]);
  const [filteredRows, setFilteredRows] = useState(0);
  const [unfilteredRows, setUnfilteredRows] = useState(0);
  const [selectedKeys, setSelectedKeys] = useState<string[]>([]);
  const [columnSearch, setColumnSearch] = useState('');
  const [format, setFormat] = useState<PbnDownloadFormat>('xlsx');
  const [ignoreFilters, setIgnoreFilters] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [isDownloading, setIsDownloading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const initializedSelection = useRef(false);

  useEffect(() => {
    let active = true;
    setIsLoading(true);
    setError(null);
    void apiClient.getPbnOpenDownloadColumns(filters)
      .then((res) => {
        if (!active) return;
        setColumns(res.columns);
        setFilteredRows(res.total_rows);
        setUnfilteredRows(res.unfiltered_rows);
        if (!initializedSelection.current) {
          setSelectedKeys(res.columns.filter((col) => col.default_selected).map((col) => col.key));
          initializedSelection.current = true;
        }
      })
      .catch((err: unknown) => {
        if (active) setError(err instanceof Error ? err.message : String(err));
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });
    return () => { active = false; };
  }, [filters]);

  const selectedSet = useMemo(() => new Set(selectedKeys), [selectedKeys]);
  const query = columnSearch.trim().toLowerCase();

  const toggleColumn = (key: string, checked: boolean) => {
    setSelectedKeys((prev) => (
      checked ? [...new Set([...prev, key])] : prev.filter((item) => item !== key)
    ));
  };

  const setGroupSelection = (group: PbnDownloadColumnGroup, selectAll: boolean) => {
    const groupKeys = columns.filter((col) => col.group === group).map((col) => col.key);
    setSelectedKeys((prev) => {
      if (selectAll) return [...new Set([...prev, ...groupKeys])];
      const removeSet = new Set(groupKeys);
      return prev.filter((item) => !removeSet.has(item));
    });
  };

  const resetToDefault = () => {
    setSelectedKeys(columns.filter((col) => col.default_selected).map((col) => col.key));
  };

  const handleDownload = async () => {
    if (selectedKeys.length === 0) return;
    setIsDownloading(true);
    setError(null);
    try {
      const orderedSelection = columns.filter((col) => selectedSet.has(col.key)).map((col) => col.key);
      const blob = await apiClient.downloadPbnOpenDataset({
        filters,
        columns: orderedSelection,
        format,
        ignore_filters: ignoreFilters,
      });
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement('a');
      anchor.href = url;
      anchor.download = format === 'csv' ? 'insight-hub-dataset.csv' : 'insight-hub-dataset.xlsx';
      document.body.append(anchor);
      anchor.click();
      anchor.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 0);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setIsDownloading(false);
    }
  };

  const targetRowCount = ignoreFilters ? unfilteredRows : filteredRows;

  return (
    <div className="space-y-4">
      <section className="ih-panel rounded-2xl border border-slate-800 bg-slate-900/75 p-5">
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-800 pb-4">
          <div>
            <h2 className="text-base font-bold text-slate-100">Unduh Dataset Aktif (fetch_pbnopen)</h2>
            <p className="mt-1 text-xs text-slate-400">
              Pilih kolom dari dataset aktif maupun kolom referensi tambahan sebelum mengunduh file.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded-lg border border-sky-500/35 bg-sky-500/15 px-3 py-1.5 font-mono text-xs font-semibold text-sky-200">
              {targetRowCount.toLocaleString()} baris · {selectedKeys.length} kolom dipilih
            </span>
            <button
              type="button"
              onClick={resetToDefault}
              disabled={isLoading || columns.length === 0}
              className="rounded-xl border border-slate-700 bg-slate-800/70 px-3 py-1.5 text-xs font-semibold text-slate-200 transition hover:bg-slate-700 disabled:opacity-40"
            >
              Reset ke Default
            </button>
            <button
              type="button"
              onClick={() => void handleDownload()}
              disabled={isLoading || isDownloading || selectedKeys.length === 0 || targetRowCount === 0}
              className="btn-primary px-4 py-2 text-xs font-bold disabled:cursor-not-allowed disabled:opacity-45"
            >
              {isDownloading ? 'Menyiapkan File…' : `Unduh ${format === 'xlsx' ? 'Excel (.xlsx)' : 'CSV (.csv)'}`}
            </button>
          </div>
        </div>

        <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-3">
            <div role="group" aria-label="Format unduhan" className="inline-flex rounded-xl border border-slate-700 bg-slate-950/60 p-1 text-xs">
              {(['xlsx', 'csv'] as const).map((option) => (
                <button
                  key={option}
                  type="button"
                  aria-pressed={format === option}
                  onClick={() => setFormat(option)}
                  className={`rounded-lg px-3 py-1 font-semibold transition ${
                    format === option ? 'bg-sky-500 text-white' : 'text-slate-300 hover:text-white'
                  }`}
                >
                  {option === 'xlsx' ? 'Excel (.xlsx)' : 'CSV (.csv)'}
                </button>
              ))}
            </div>
            <label className="inline-flex cursor-pointer items-center gap-2 text-xs text-slate-300">
              <input
                type="checkbox"
                checked={ignoreFilters}
                onChange={(event) => setIgnoreFilters(event.target.checked)}
                className="accent-sky-400"
              />
              <span>Abaikan filter aktif (unduh seluruh {unfilteredRows.toLocaleString()} pegawai)</span>
            </label>
          </div>
          <input
            type="search"
            value={columnSearch}
            onChange={(event) => setColumnSearch(event.target.value)}
            aria-label="Cari nama kolom dataset"
            placeholder="Cari kolom atau tabel referensi..."
            className="input w-full py-1.5 text-xs sm:w-64"
          />
        </div>

        {error && (
          <p role="alert" className="mt-3 rounded-xl border border-rose-500/35 bg-rose-500/10 px-3 py-2 text-xs text-rose-200">
            {error}
          </p>
        )}
      </section>

      {isLoading && columns.length === 0 ? (
        <div className="ih-panel rounded-2xl border border-slate-800 bg-slate-900/75 p-8 text-center text-sm text-slate-400">
          Memuat daftar kolom dataset…
        </div>
      ) : (
        <div className="space-y-4">
          {GROUP_META.map(({ id, title, subtitle }) => {
            const groupColumns = columns.filter((col) => col.group === id);
            const visibleColumns = query
              ? groupColumns.filter(
                (col) => col.label.toLowerCase().includes(query) || col.source_table.toLowerCase().includes(query),
              )
              : groupColumns;
            const selectedCount = groupColumns.filter((col) => selectedSet.has(col.key)).length;
            return (
              <section key={id} className="ih-panel rounded-2xl border border-slate-800 bg-slate-900/75 p-4">
                <div className="flex flex-wrap items-start justify-between gap-2 border-b border-slate-800 pb-3">
                  <div>
                    <h3 className="text-sm font-bold text-slate-100">
                      {title}
                      <span className="ml-2 font-mono text-xs font-normal text-slate-400">({selectedCount}/{groupColumns.length})</span>
                    </h3>
                    <p className="mt-0.5 text-xs text-slate-400">{subtitle}</p>
                  </div>
                  <div className="flex items-center gap-2 text-xs">
                    <button type="button" onClick={() => setGroupSelection(id, true)} className="rounded-lg border border-slate-700 px-2.5 py-1 font-semibold text-sky-300 hover:bg-slate-800">
                      Pilih semua
                    </button>
                    <button type="button" onClick={() => setGroupSelection(id, false)} disabled={selectedCount === 0} className="rounded-lg border border-slate-700 px-2.5 py-1 font-semibold text-slate-300 hover:bg-slate-800 disabled:opacity-40">
                      Kosongkan
                    </button>
                  </div>
                </div>
                <div className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                  {visibleColumns.map((col) => (
                    <label key={col.key} className="ih-subpanel flex cursor-pointer items-center gap-2 rounded-xl border border-slate-800 bg-slate-950/50 px-3 py-2 text-xs text-slate-200 transition hover:border-slate-600">
                      <input type="checkbox" checked={selectedSet.has(col.key)} onChange={(event) => toggleColumn(col.key, event.target.checked)} className="shrink-0 accent-sky-400" />
                      <span className="min-w-0 flex-1 truncate font-medium" title={`${col.label} (${col.source_table})`}>{col.label}</span>
                    </label>
                  ))}
                  {visibleColumns.length === 0 && (
                    <p className="col-span-full py-2 text-xs text-slate-500">Tidak ada kolom yang cocok dengan pencarian.</p>
                  )}
                </div>
              </section>
            );
          })}
        </div>
      )}
    </div>
  );
}
