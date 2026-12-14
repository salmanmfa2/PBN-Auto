import { useEffect, useMemo, useState } from 'react';
import { MobileRotationCardList } from '../../features/insight/components/MobileInsightModals';
import { useViewport } from '../../hooks/useViewport';
import * as apiClient from '../../services/api';
import type {
  PbnDashboardFilters,
  PbnDashboardRotationPerson,
  PbnRetirementHorizon,
} from '../../types';
import { FullScreenSheet } from '../mobile/FullScreenSheet';
import { ResponsiveDataView } from '../mobile/ResponsiveDataView';

const ESELON_COLORS: Record<string, string> = {
  'Eselon II': '#f43f5e',
  'Eselon III': '#f59e0b',
  'Eselon IV': '#0ea5e9',
  Fungsional: '#10b981',
  Pelaksana: '#8b5cf6',
  Lainnya: '#64748b',
  'Tidak diketahui': '#475569',
};

function eselonColor(label: string): string {
  return ESELON_COLORS[label] ?? '#64748b';
}

interface RetirementForecastPanelProps {
  forecast: PbnRetirementHorizon[];
  selectedMonths: number;
  onSelect: (months: number) => void;
  onOpenTable: (months: number) => void;
}

export function RetirementForecastPanel({
  forecast,
  selectedMonths,
  onSelect,
  onOpenTable,
}: RetirementForecastPanelProps) {
  const maxTotal = Math.max(1, ...forecast.map((item) => item.total));
  const selected = forecast.find((item) => item.months === selectedMonths) ?? forecast[0];
  const legend = useMemo(() => {
    const labels = new Set<string>();
    forecast.forEach((item) => item.by_eselon.forEach((part) => labels.add(part.label)));
    return Array.from(labels);
  }, [forecast]);

  if (forecast.length === 0) return null;

  return (
    <section className="ih-panel rounded-2xl border border-slate-800 bg-slate-900/75 p-5">
      <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-sm font-bold text-slate-100">Proyeksi Gelombang Pensiun</h2>
          <p className="mt-0.5 text-xs text-slate-400">
            Kumulatif pegawai yang pensiun dalam rentang waktu (BUP 58 th; Eselon ID 2 dan 11 = 60 th)
          </p>
        </div>
        <div className="no-scrollbar flex flex-nowrap gap-1.5 overflow-x-auto pb-1 sm:flex-wrap sm:pb-0" role="tablist" aria-label="Rentang proyeksi">
          {forecast.map((item) => (
            <button
              key={item.months}
              type="button"
              role="tab"
              aria-selected={item.months === selectedMonths}
              onClick={() => onSelect(item.months)}
              className={`min-h-[36px] shrink-0 whitespace-nowrap rounded-lg border px-2.5 py-1 text-xs font-semibold transition ${
                item.months === selectedMonths
                  ? 'border-amber-400/60 bg-amber-500/20 text-amber-200'
                  : 'border-slate-700 text-slate-300 hover:bg-slate-800'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>

      <div className="grid gap-5 lg:grid-cols-[1.6fr_1fr]">
        <div className="space-y-2.5">
          {forecast.map((item) => (
            <div
              key={item.months}
              className={`rounded-xl border px-3 py-2.5 transition ${
                item.months === selectedMonths
                  ? 'border-amber-400/40 bg-amber-500/5'
                  : 'border-slate-800'
              }`}
            >
              <div className="mb-1.5 flex items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => onSelect(item.months)}
                  className="text-xs font-semibold text-slate-200"
                >
                  {item.label}
                </button>
                <div className="flex items-center gap-2">
                  <span className="font-mono text-sm font-bold tabular-nums text-amber-300">
                    {item.total.toLocaleString()}
                  </span>
                  <button
                    type="button"
                    disabled={item.total === 0}
                    onClick={() => onOpenTable(item.months)}
                    className="rounded-md border border-amber-400/40 bg-amber-500/15 px-2 py-0.5 text-[11px] font-semibold text-amber-200 transition hover:bg-amber-500/25 disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    Lihat tabel
                  </button>
                </div>
              </div>
              <div className="flex h-3 overflow-hidden rounded-full bg-slate-800">
                <div className="flex h-full" style={{ width: `${(item.total / maxTotal) * 100}%` }}>
                  {item.by_eselon.map((part) => (
                    <div
                      key={part.label}
                      style={{
                        width: `${item.total ? (part.count / item.total) * 100 : 0}%`,
                        backgroundColor: eselonColor(part.label),
                      }}
                      title={`${part.label}: ${part.count.toLocaleString()}`}
                    />
                  ))}
                </div>
              </div>
            </div>
          ))}
          <div className="flex flex-wrap gap-x-4 gap-y-1 pt-1">
            {legend.map((label) => (
              <span key={label} className="inline-flex items-center gap-1.5 text-[11px] text-slate-400">
                <span
                  className="h-2.5 w-2.5 rounded-sm"
                  style={{ backgroundColor: eselonColor(label) }}
                />
                {label}
              </span>
            ))}
          </div>
        </div>

        <div className="rounded-xl border border-slate-800 p-3.5">
          <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
            Unit Eselon II paling terdampak · {selected?.label}
          </p>
          {selected && selected.top_units.length > 0 ? (
            <ul className="mt-3 space-y-2">
              {selected.top_units.map((unit) => (
                <li key={unit.label} className="flex items-center justify-between gap-3 text-xs">
                  <span className="line-clamp-1 text-slate-200" title={unit.label}>
                    {unit.label}
                  </span>
                  <span className="font-mono font-semibold tabular-nums text-amber-300">
                    {unit.count.toLocaleString()}
                  </span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-3 text-xs text-slate-500">Tidak ada pegawai pensiun pada rentang ini.</p>
          )}
        </div>
      </div>
    </section>
  );
}

interface RotationPeopleModalProps {
  filters: PbnDashboardFilters;
  onClose: () => void;
}

export function RotationPeopleModal({ filters, onClose }: RotationPeopleModalProps) {
  const { isMobile } = useViewport();
  const [mobileViewMode, setMobileViewMode] = useState<'cards' | 'table'>('cards');
  const [people, setPeople] = useState<PbnDashboardRotationPerson[]>([]);
  const [thresholdYears, setThresholdYears] = useState(4);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState('');

  useEffect(() => {
    let active = true;
    setIsLoading(true);
    setError(null);
    void apiClient
      .getPbnOpenDatabaseRotationPeople(filters)
      .then((result) => {
        if (!active) return;
        setPeople(result.people);
        setThresholdYears(result.threshold_years);
      })
      .catch((requestError: Error) => {
        if (active) setError(requestError.message);
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });
    return () => {
      active = false;
    };
  }, [filters]);

  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase();
    if (!query) return people;
    return people.filter((person) => (
      [
        person.nip,
        person.nama_gelar,
        person.unit_eselon_ii,
        person.jabatan,
        person.eselon,
        person.masa_jabatan,
      ].some((field) => field?.toLowerCase().includes(query))
    ));
  }, [people, search]);

  const exportCsv = () => {
    if (filtered.length === 0) return;
    const headers = ['NIP', 'Nama Gelar', 'UE-II', 'Jabatan', 'Eselon', 'TMT Jabatan', 'Masa Jabatan'];
    const escapeCell = (val: unknown) => `"${String(val ?? '').replace(/"/g, '""')}"`;
    const rows = filtered.map((person) => [
      person.nip,
      person.nama_gelar,
      person.unit_eselon_ii,
      person.jabatan,
      person.eselon,
      person.tmt_jabatan,
      person.masa_jabatan,
    ].map(escapeCell).join(','));
    const csv = [headers.join(','), ...rows].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `insight-hub-evaluasi-rotasi-${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.append(link);
    link.click();
    link.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 0);
  };

  const renderRotationTable = () => (
    <div className="min-h-0 flex-1 overflow-auto">
      <table className="w-full min-w-[980px] border-collapse text-left text-sm">
        <thead className="ih-table-head sticky top-0 z-10 bg-slate-950 text-xs uppercase tracking-wider text-slate-400">
          <tr>
            {['NIP', 'Nama Gelar', 'UE-II', 'Jabatan', 'Eselon', 'TMT Jabatan', 'Masa Jabatan'].map((column) => (
              <th key={column} className="border-b border-slate-800 px-3.5 py-3 font-semibold">
                {column}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-800/70">
          {filtered.map((person, index) => (
            <tr
              key={`${person.nip ?? 'no-nip'}-${index}`}
              className="transition-colors hover:bg-slate-800/40"
            >
              <td className="px-3.5 py-2.5 font-mono text-xs tabular-nums text-slate-300">{person.nip ?? '—'}</td>
              <td className="px-3.5 py-2.5 font-medium text-slate-100">{person.nama_gelar ?? '—'}</td>
              <td className="px-3.5 py-2.5 text-slate-300">{person.unit_eselon_ii ?? '—'}</td>
              <td className="px-3.5 py-2.5 text-slate-300">{person.jabatan ?? '—'}</td>
              <td className="px-3.5 py-2.5 text-slate-300">{person.eselon ?? '—'}</td>
              <td className="px-3.5 py-2.5 font-mono text-xs tabular-nums text-slate-300">{person.tmt_jabatan ?? '—'}</td>
              <td className="px-3.5 py-2.5 font-mono text-xs tabular-nums text-amber-300">{person.masa_jabatan}</td>
            </tr>
          ))}
          {!isLoading && filtered.length === 0 && !error && (
            <tr>
              <td colSpan={7} className="px-4 py-10 text-center text-sm text-slate-500">
                Tidak ada pegawai dengan masa jabatan ≥ {thresholdYears} tahun pada filter ini.
              </td>
            </tr>
          )}
          {isLoading && people.length === 0 && (
            <tr>
              <td colSpan={7} className="px-4 py-10 text-center text-sm text-slate-500">
                Memuat daftar pegawai…
              </td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  );

  if (isMobile) {
    return (
      <FullScreenSheet
        isOpen={true}
        onClose={onClose}
        title="Pegawai Perlu Evaluasi Rotasi"
        subtitle={
          isLoading
            ? 'Memperbarui daftar…'
            : `Masa jabatan ≥ ${thresholdYears} th · ${filtered.length.toLocaleString()} pegawai`
        }
        headerRight={(
          <button
            type="button"
            disabled={filtered.length === 0}
            onClick={exportCsv}
            className="btn-secondary min-h-[40px] !rounded-xl !px-3 text-xs font-semibold disabled:opacity-40"
          >
            CSV
          </button>
        )}
      >
        <div className="space-y-3">
          <input
            type="search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Cari NIP, nama, UE-II, jabatan…"
            aria-label="Cari pegawai evaluasi rotasi"
            className="input py-2 text-xs"
          />
          {error && (
            <p role="alert" className="text-sm text-rose-300">
              Could not load rotation employees: {error}
            </p>
          )}
          <ResponsiveDataView
            mode={mobileViewMode}
            onChangeMode={setMobileViewMode}
            countLabel={`${filtered.length.toLocaleString()} pegawai`}
            cardContent={
              isLoading && people.length === 0
                ? <p className="py-10 text-center text-sm text-slate-500">Memuat daftar pegawai…</p>
                : <MobileRotationCardList people={filtered} thresholdYears={thresholdYears} />
            }
            tableContent={renderRotationTable()}
          />
        </div>
      </FullScreenSheet>
    );
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-3 backdrop-blur-xs sm:p-6"
      role="presentation"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="dashboard-rotation-title"
        className="ih-modal flex max-h-[90vh] w-full max-w-7xl flex-col overflow-hidden rounded-2xl border border-slate-700 bg-slate-900 shadow-2xl"
      >
        <header className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 px-4 py-3.5 sm:px-6">
          <div>
            <h2 id="dashboard-rotation-title" className="text-base font-bold text-slate-100">
              Pegawai Perlu Evaluasi Rotasi
            </h2>
            <p className="mt-0.5 text-xs text-slate-400">
              {isLoading
                ? 'Memperbarui daftar…'
                : `Masa jabatan ≥ ${thresholdYears} tahun · menampilkan ${filtered.length.toLocaleString()} dari ${people.length.toLocaleString()} pegawai (terlama lebih dulu)`}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <input
              type="search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Cari NIP, nama, UE-II, jabatan…"
              aria-label="Cari pegawai evaluasi rotasi"
              className="input w-60 py-1.5 text-xs"
            />
            <button
              type="button"
              disabled={filtered.length === 0}
              onClick={exportCsv}
              className="btn-secondary !rounded-xl !px-3 !py-1.5 text-xs font-semibold disabled:opacity-40"
            >
              Export CSV
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close rotation table"
              className="rounded-xl border border-slate-700 px-3 py-1.5 text-xs font-semibold text-slate-200 transition hover:bg-slate-800"
            >
              Tutup
            </button>
          </div>
        </header>

        {error && (
          <p role="alert" className="px-4 py-3 text-sm text-rose-300 sm:px-6">
            Could not load rotation employees: {error}
          </p>
        )}

        {renderRotationTable()}
      </section>
    </div>
  );
}
