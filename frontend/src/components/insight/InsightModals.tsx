import { useEffect, useMemo, useState } from 'react';
import {
  MobilePeopleCardList,
  MobileRetirementCardList,
} from '../../features/insight/components/MobileInsightModals';
import { useViewport } from '../../hooks/useViewport';
import * as apiClient from '../../services/api';
import type {
  PbnDashboardFilters,
  PbnDashboardPeopleResponse,
  PbnDashboardRetirementPerson,
  PbnRetirementHorizon,
} from '../../types';
import { FullScreenSheet } from '../mobile/FullScreenSheet';
import { ResponsiveDataView } from '../mobile/ResponsiveDataView';

const ALL_PEOPLE_COLUMNS = [
  'No',
  'Nama',
  'NIP',
  'Eselon',
  'Eselon ID',
  'Jabatan',
  'Gol',
  'Pangkat',
  'Pendidikan Terakhir (Th.)',
  'Jurusan',
  'Universitas/Sekolah Tinggi',
  'Unit Eselon II',
  'Unit Eselon III',
  'Unit Eselon IV',
  'Tanggal Lahir',
  'Usia',
  'Agama',
  'Sex',
  'Region Homebase',
  'Homebase',
  'Rumpun Pendidikan',
];

const DEFAULT_PEOPLE_COLUMNS = [
  'No',
  'Nama',
  'Eselon',
  'Jabatan',
  'Pendidikan Terakhir (Th.)',
  'Jurusan',
  'Universitas/Sekolah Tinggi',
];

function downloadCsv(filename: string, headers: string[], rows: string[]) {
  const csv = [headers.join(','), ...rows].join('\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.append(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 0);
}

const escapeCsvCell = (val: unknown) => `"${String(val ?? '').replace(/"/g, '""')}"`;

interface EmployeeTableModalProps {
  datasetId: string;
  sheetName: string;
  isDatabaseSource: boolean;
  filters: PbnDashboardFilters;
  onClose: () => void;
}

export function EmployeeTableModal({
  datasetId,
  sheetName,
  isDatabaseSource,
  filters,
  onClose,
}: EmployeeTableModalProps) {
  const { isMobile } = useViewport();
  const [mobileViewMode, setMobileViewMode] = useState<'cards' | 'table'>('cards');
  const [people, setPeople] = useState<PbnDashboardPeopleResponse['people']>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [visibleColumns, setVisibleColumns] = useState<string[]>(DEFAULT_PEOPLE_COLUMNS);
  const [showColumnChooser, setShowColumnChooser] = useState(false);

  useEffect(() => {
    let active = true;
    setIsLoading(true);
    setError(null);
    const request = isDatabaseSource
      ? apiClient.getPbnOpenDatabaseDashboardPeople(filters)
      : apiClient.getPbnDashboardPeople(datasetId, sheetName, filters);

    void request
      .then((result) => {
        if (active) setPeople(result.people);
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
  }, [datasetId, sheetName, isDatabaseSource, filters]);

  const filteredPeople = useMemo(() => {
    const query = search.trim().toLowerCase();
    if (!query) return people;
    return people.filter((person) => (
      [
        person.Nama,
        person.Eselon,
        person.Jabatan,
        person.Jurusan,
        person['Universitas/Sekolah Tinggi'],
      ].some((field) => field?.toLowerCase().includes(query))
    ));
  }, [people, search]);

  const exportCsv = () => {
    if (filteredPeople.length === 0) return;
    const availableColumns = visibleColumns.filter((column) => (
      column === 'No'
      || Object.prototype.hasOwnProperty.call(filteredPeople[0], column)
    ));
    const rows = filteredPeople.map((person) => availableColumns.map((column) => {
      if (column === 'No') return escapeCsvCell(person.index);
      return escapeCsvCell((person as unknown as Record<string, unknown>)[column]);
    }).join(','));
    downloadCsv(`insight-hub-pegawai-${new Date().toISOString().slice(0, 10)}.csv`, availableColumns, rows);
  };

  const renderPeopleTable = () => (
    <div className="min-h-0 flex-1 overflow-auto">
      <table className="w-full min-w-[900px] border-collapse text-left text-sm">
        <thead className="ih-table-head sticky top-0 z-10 bg-slate-950 text-xs uppercase tracking-wider text-slate-400">
          <tr>
            {visibleColumns.map((column) => (
              <th key={column} className="border-b border-slate-800 px-3.5 py-3 font-semibold">
                {column}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-800/70">
          {filteredPeople.map((person) => (
            <tr
              key={`${person.index}-${person.Nama ?? ''}`}
              className="transition-colors hover:bg-slate-800/40"
            >
              {visibleColumns.map((column) => (
                <td
                  key={column}
                  className={
                    column === 'No'
                      ? 'px-3.5 py-2.5 font-mono text-xs tabular-nums text-slate-400'
                      : column === 'Nama'
                        ? 'px-3.5 py-2.5 font-medium text-slate-100'
                        : 'px-3.5 py-2.5 text-slate-300'
                  }
                >
                  {column === 'No'
                    ? person.index
                    : ((person as unknown as Record<string, unknown>)[column] as string | number | null)
                      ?? '—'}
                </td>
              ))}
            </tr>
          ))}

          {!isLoading && filteredPeople.length === 0 && !error && (
            <tr>
              <td colSpan={visibleColumns.length} className="px-4 py-10 text-center text-sm text-slate-500">
                Tidak ada pegawai yang sesuai dengan kriteria pencarian atau filter.
              </td>
            </tr>
          )}

          {isLoading && people.length === 0 && (
            <tr>
              <td colSpan={visibleColumns.length} className="px-4 py-10 text-center text-sm text-slate-500">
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
        title="Daftar Pegawai Sesuai Filter"
        subtitle={
          isLoading
            ? 'Memperbarui daftar…'
            : `${filteredPeople.length.toLocaleString()} dari ${people.length.toLocaleString()} pegawai`
        }
        headerRight={(
          <button
            type="button"
            disabled={filteredPeople.length === 0}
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
            placeholder="Cari nama, jabatan, jurusan…"
            aria-label="Cari pegawai dalam tabel"
            className="input py-2 text-xs"
          />
          {error && (
            <p role="alert" className="text-sm text-rose-300">
              Could not load employees: {error}
            </p>
          )}
          <ResponsiveDataView
            mode={mobileViewMode}
            onChangeMode={setMobileViewMode}
            countLabel={`${filteredPeople.length.toLocaleString()} pegawai`}
            cardContent={
              isLoading && people.length === 0
                ? <p className="py-10 text-center text-sm text-slate-500">Memuat daftar pegawai…</p>
                : <MobilePeopleCardList people={filteredPeople} />
            }
            tableContent={renderPeopleTable()}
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
        aria-labelledby="dashboard-people-title"
        className="ih-modal flex max-h-[90vh] w-full max-w-7xl flex-col overflow-hidden rounded-2xl border border-slate-700 bg-slate-900 shadow-2xl"
      >
        <header className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 px-4 py-3.5 sm:px-6">
          <div>
            <h2 id="dashboard-people-title" className="text-base font-bold text-slate-100">
              Daftar Pegawai Sesuai Filter
            </h2>
            <p className="mt-0.5 text-xs text-slate-400">
              {isLoading
                ? 'Memperbarui daftar…'
                : `Menampilkan ${filteredPeople.length.toLocaleString()} dari ${people.length.toLocaleString()} pegawai`}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <input
              type="search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Cari nama, jabatan, jurusan…"
              aria-label="Cari pegawai dalam tabel"
              className="input w-56 py-1.5 text-xs"
            />
            <button
              type="button"
              disabled={filteredPeople.length === 0}
              onClick={exportCsv}
              className="btn-secondary !rounded-xl !px-3 !py-1.5 text-xs font-semibold disabled:opacity-40"
            >
              Export CSV
            </button>
            {isDatabaseSource && (
              <button
                type="button"
                onClick={() => setShowColumnChooser((current) => !current)}
                className="btn-secondary !rounded-xl !px-3 !py-1.5 text-xs font-semibold"
              >
                Pilih Kolom
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="Close employee table"
              className="rounded-xl border border-slate-700 px-3 py-1.5 text-xs font-semibold text-slate-200 transition hover:bg-slate-800"
            >
              Tutup
            </button>
          </div>
        </header>

        {error && (
          <p role="alert" className="px-4 py-3 text-sm text-rose-300 sm:px-6">
            Could not load employees: {error}
          </p>
        )}

        {showColumnChooser && (
          <div className="border-b border-slate-800 px-4 py-3 sm:px-6">
            <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-slate-400">
              Kolom tabel
            </p>
            <div className="flex flex-wrap gap-2">
              {ALL_PEOPLE_COLUMNS.map((column) => {
                const checked = visibleColumns.includes(column);
                return (
                  <label
                    key={column}
                    className={`inline-flex cursor-pointer items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs ${
                      checked
                        ? 'border-sky-500/50 bg-sky-500/10 text-sky-200'
                        : 'border-slate-800 text-slate-400'
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={(event) => {
                        setVisibleColumns((current) => (
                          event.target.checked
                            ? [...current, column]
                            : current.filter((item) => item !== column)
                        ));
                      }}
                    />
                    {column}
                  </label>
                );
              })}
            </div>
          </div>
        )}

        {renderPeopleTable()}
      </section>
    </div>
  );
}

interface RetirementTableModalProps {
  filters: PbnDashboardFilters;
  horizon: number;
  forecastHorizons: PbnRetirementHorizon[];
  onChangeHorizon: (months: number) => void;
  onClose: () => void;
}

export function RetirementTableModal({
  filters,
  horizon,
  forecastHorizons,
  onChangeHorizon,
  onClose,
}: RetirementTableModalProps) {
  const { isMobile } = useViewport();
  const [mobileViewMode, setMobileViewMode] = useState<'cards' | 'table'>('cards');
  const [people, setPeople] = useState<PbnDashboardRetirementPerson[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState('');

  useEffect(() => {
    let active = true;
    setIsLoading(true);
    setError(null);
    void apiClient
      .getPbnOpenDatabaseRetirementPeople(filters, horizon)
      .then((result) => {
        if (active) setPeople(result.people);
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
  }, [filters, horizon]);

  const filteredPeople = useMemo(() => {
    const query = search.trim().toLowerCase();
    if (!query) return people;
    return people.filter((person) => (
      [
        person.nip,
        person.nama_gelar,
        person.unit_eselon_ii,
        person.jabatan,
        person.eselon,
        person.age,
        person.tanggal_pensiun,
      ].some((field) => field?.toLowerCase().includes(query))
    ));
  }, [people, search]);

  const horizonLabel = useMemo(
    () => forecastHorizons.find((item) => item.months === horizon)?.label ?? `${horizon} Bulan`,
    [forecastHorizons, horizon],
  );

  const exportCsv = () => {
    if (filteredPeople.length === 0) return;
    const headers = ['NIP', 'Nama Gelar', 'UE-II', 'Jabatan', 'Eselon', 'Age', 'Tanggal Pensiun'];
    const rows = filteredPeople.map((person) => [
      escapeCsvCell(person.nip),
      escapeCsvCell(person.nama_gelar),
      escapeCsvCell(person.unit_eselon_ii),
      escapeCsvCell(person.jabatan),
      escapeCsvCell(person.eselon),
      escapeCsvCell(person.age),
      escapeCsvCell(person.tanggal_pensiun),
    ].join(','));
    downloadCsv(
      `insight-hub-mendekati-pensiun-${horizon}bln-${new Date().toISOString().slice(0, 10)}.csv`,
      headers,
      rows,
    );
  };

  const renderRetirementTable = () => (
    <div className="min-h-0 flex-1 overflow-auto">
      <table className="w-full min-w-[980px] border-collapse text-left text-sm">
        <thead className="ih-table-head sticky top-0 z-10 bg-slate-950 text-xs uppercase tracking-wider text-slate-400">
          <tr>
            <th className="border-b border-slate-800 px-3.5 py-3 font-semibold">NIP</th>
            <th className="border-b border-slate-800 px-3.5 py-3 font-semibold">Nama Gelar</th>
            <th className="border-b border-slate-800 px-3.5 py-3 font-semibold">UE-II</th>
            <th className="border-b border-slate-800 px-3.5 py-3 font-semibold">Jabatan</th>
            <th className="border-b border-slate-800 px-3.5 py-3 font-semibold">Eselon</th>
            <th className="border-b border-slate-800 px-3.5 py-3 font-semibold">Age</th>
            <th className="border-b border-slate-800 px-3.5 py-3 font-semibold">Tanggal Pensiun</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-800/70">
          {filteredPeople.map((person, index) => (
            <tr
              key={`${person.nip ?? 'no-nip'}-${person.nama_gelar ?? 'no-name'}-${index}`}
              className="transition-colors hover:bg-slate-800/40"
            >
              <td className="px-3.5 py-2.5 font-mono text-xs tabular-nums text-slate-300">
                {person.nip ?? '—'}
              </td>
              <td className="px-3.5 py-2.5 font-medium text-slate-100">
                {person.nama_gelar ?? '—'}
              </td>
              <td className="px-3.5 py-2.5 text-slate-300">
                {person.unit_eselon_ii ?? '—'}
              </td>
              <td className="px-3.5 py-2.5 text-slate-300">
                {person.jabatan ?? '—'}
              </td>
              <td className="px-3.5 py-2.5 text-slate-300">
                {person.eselon ?? '—'}
              </td>
              <td className="px-3.5 py-2.5 font-mono text-xs tabular-nums text-amber-300">
                {person.age}
              </td>
              <td className="px-3.5 py-2.5 font-mono text-xs tabular-nums text-slate-300">
                {person.tanggal_pensiun}
              </td>
            </tr>
          ))}

          {!isLoading && filteredPeople.length === 0 && !error && (
            <tr>
              <td colSpan={7} className="px-4 py-10 text-center text-sm text-slate-500">
                Tidak ada pegawai mendekati pensiun yang sesuai dengan kriteria pencarian atau filter.
              </td>
            </tr>
          )}

          {isLoading && people.length === 0 && (
            <tr>
              <td colSpan={7} className="px-4 py-10 text-center text-sm text-slate-500">
                Memuat daftar pegawai mendekati pensiun…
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
        title={`Pegawai Mendekati Pensiun · ${horizonLabel}`}
        subtitle={
          isLoading
            ? 'Memperbarui daftar…'
            : `${filteredPeople.length.toLocaleString()} dari ${people.length.toLocaleString()} pegawai`
        }
        headerRight={(
          <button
            type="button"
            disabled={filteredPeople.length === 0}
            onClick={exportCsv}
            className="btn-secondary min-h-[40px] !rounded-xl !px-3 text-xs font-semibold disabled:opacity-40"
          >
            CSV
          </button>
        )}
      >
        <div className="space-y-3">
          {forecastHorizons.length > 0 && (
            <div className="no-scrollbar flex flex-nowrap gap-1.5 overflow-x-auto pb-1">
              {forecastHorizons.map((item) => (
                <button
                  key={item.months}
                  type="button"
                  onClick={() => onChangeHorizon(item.months)}
                  className={`min-h-[38px] shrink-0 whitespace-nowrap rounded-lg border px-3 py-1 text-xs font-semibold transition ${
                    item.months === horizon
                      ? 'border-amber-400/60 bg-amber-500/20 text-amber-200'
                      : 'border-slate-700 text-slate-300 hover:bg-slate-800'
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>
          )}
          <input
            type="search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Cari NIP, nama, UE-II, jabatan…"
            aria-label="Cari pegawai mendekati pensiun"
            className="input py-2 text-xs"
          />
          {error && (
            <p role="alert" className="text-sm text-rose-300">
              Could not load retirement employees: {error}
            </p>
          )}
          <ResponsiveDataView
            mode={mobileViewMode}
            onChangeMode={setMobileViewMode}
            countLabel={`${filteredPeople.length.toLocaleString()} pegawai`}
            cardContent={
              isLoading && people.length === 0
                ? <p className="py-10 text-center text-sm text-slate-500">Memuat daftar pegawai mendekati pensiun…</p>
                : <MobileRetirementCardList people={filteredPeople} />
            }
            tableContent={renderRetirementTable()}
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
        aria-labelledby="dashboard-retirement-title"
        className="ih-modal flex max-h-[90vh] w-full max-w-6xl flex-col overflow-hidden rounded-2xl border border-slate-700 bg-slate-900 shadow-2xl"
      >
        <header className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 px-4 py-3.5 sm:px-6">
          <div>
            <h2 id="dashboard-retirement-title" className="text-base font-bold text-slate-100">
              Pegawai Mendekati Pensiun · {horizonLabel}
            </h2>
            <p className="mt-0.5 text-xs text-slate-400">
              {isLoading
                ? 'Memperbarui daftar…'
                : `Menampilkan ${filteredPeople.length.toLocaleString()} dari ${people.length.toLocaleString()} pegawai`}
            </p>
            {forecastHorizons.length > 0 && (
              <div className="mt-2 flex flex-wrap gap-1.5">
                {forecastHorizons.map((item) => (
                  <button
                    key={item.months}
                    type="button"
                    onClick={() => onChangeHorizon(item.months)}
                    className={`rounded-md border px-2 py-0.5 text-[11px] font-semibold transition ${
                      item.months === horizon
                        ? 'border-amber-400/60 bg-amber-500/20 text-amber-200'
                        : 'border-slate-700 text-slate-300 hover:bg-slate-800'
                    }`}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <input
              type="search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Cari NIP, nama, UE-II, jabatan…"
              aria-label="Cari pegawai mendekati pensiun"
              className="input w-60 py-1.5 text-xs"
            />
            <button
              type="button"
              disabled={filteredPeople.length === 0}
              onClick={exportCsv}
              className="btn-secondary !rounded-xl !px-3 !py-1.5 text-xs font-semibold disabled:opacity-40"
            >
              Export CSV
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close retirement table"
              className="rounded-xl border border-slate-700 px-3 py-1.5 text-xs font-semibold text-slate-200 transition hover:bg-slate-800"
            >
              Tutup
            </button>
          </div>
        </header>

        {error && (
          <p role="alert" className="px-4 py-3 text-sm text-rose-300 sm:px-6">
            Could not load retirement employees: {error}
          </p>
        )}

        {renderRetirementTable()}
      </section>
    </div>
  );
}
