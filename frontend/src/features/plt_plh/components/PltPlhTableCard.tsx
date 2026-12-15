import { Spinner } from '../../../components/Spinner';
import type { PltPlhMonitoringRecord } from '../../../types';
import {
  formatDate,
  statusBadgeMeta,
  type PltPlhFilterTab,
  type StatusFilter,
} from '../utils/pltPlhHelpers';
import { MobilePltCardList } from './MobilePltCardList';
import { PltPlhDesktopTable } from './PltPlhDesktopTable';

interface PltPlhTableCardProps {
  records: PltPlhMonitoringRecord[];
  filteredRecords: PltPlhMonitoringRecord[];
  filterTabs: PltPlhFilterTab[];
  searchQuery: string;
  statusFilter: StatusFilter;
  isLoading: boolean;
  isMobile: boolean;
  isSaving: boolean;
  canManageRecords: boolean;
  onSearchChange: (value: string) => void;
  onStatusFilterChange: (status: StatusFilter) => void;
  onResetFilters: () => void;
  onEdit: (record: PltPlhMonitoringRecord) => void;
  onToggleActive: (record: PltPlhMonitoringRecord) => void;
  onDelete: (record: PltPlhMonitoringRecord) => void;
}

/** Monitoring records card with search, status filter tabs, desktop table, and mobile cards. */
export function PltPlhTableCard({
  records,
  filteredRecords,
  filterTabs,
  searchQuery,
  statusFilter,
  isLoading,
  isMobile,
  isSaving,
  canManageRecords,
  onSearchChange,
  onStatusFilterChange,
  onResetFilters,
  onEdit,
  onToggleActive,
  onDelete,
}: PltPlhTableCardProps) {
  const tableEl = (
    <PltPlhDesktopTable
      filteredRecords={filteredRecords}
      canManageRecords={canManageRecords}
      onEdit={onEdit}
      onToggleActive={onToggleActive}
      onDelete={onDelete}
    />
  );

  return (
    <section className="plt-card card overflow-hidden rounded-2xl">
      <div className="flex flex-col justify-between gap-4 border-b border-slate-700/80 px-5 py-4 lg:flex-row lg:items-center">
        <div>
          <h2 className="text-base font-semibold">Daftar Monitoring Record</h2>
          <p className="mt-0.5 text-xs text-slate-400">
            Menampilkan {filteredRecords.length} dari {records.length} penugasan Plt./Plh.
          </p>
        </div>

        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <div className="relative">
            <svg
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
              aria-hidden="true"
            >
              <circle cx="11" cy="11" r="7" strokeWidth={1.8} />
              <path strokeLinecap="round" strokeWidth={1.8} d="M20 20l-4-4" />
            </svg>
            <input
              type="search"
              value={searchQuery}
              onChange={(event) => onSearchChange(event.target.value)}
              placeholder="Cari pejabat, NIP, jabatan, nomor..."
              className="input w-full pl-9 sm:w-72"
            />
          </div>

          <div className="flex flex-wrap gap-1.5" role="tablist" aria-label="Filter status monitoring">
            {filterTabs.map((tab) => {
              const active = statusFilter === tab.key;
              return (
                <button
                  key={tab.key}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => onStatusFilterChange(tab.key)}
                  className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-medium transition ${
                    active
                      ? 'bg-sky-500 text-white shadow-sm'
                      : 'border border-slate-700 bg-slate-800/60 text-slate-300 hover:bg-slate-800'
                  }`}
                >
                  <span>{tab.label}</span>
                  <span className={`rounded-full px-1.5 py-0.2 text-[10px] ${active ? 'bg-white/20 text-white' : 'bg-slate-700 text-slate-300'}`}>
                    {tab.count}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {isLoading ? (
        <div className="flex justify-center p-12"><Spinner label="Memuat data…" /></div>
      ) : records.length === 0 ? (
        <div className="p-12 text-center">
          <p className="text-sm font-medium text-slate-300">Belum ada data monitoring Plt./Plh.</p>
          <p className="mt-1 text-xs text-slate-400">
            Klik tombol "Tambah Monitoring" di kanan atas untuk mencatat penugasan baru.
          </p>
        </div>
      ) : filteredRecords.length === 0 ? (
        <div className="p-12 text-center">
          <p className="text-sm font-medium text-slate-300">Tidak ada record yang sesuai filter.</p>
          <button
            type="button"
            onClick={onResetFilters}
            className="btn-secondary mt-3 text-xs"
          >
            Reset Filter
          </button>
        </div>
      ) : isMobile ? (
        <MobilePltCardList
          records={filteredRecords}
          canManageRecords={canManageRecords}
          isSaving={isSaving}
          formatDate={formatDate}
          getStatusBadgeMeta={statusBadgeMeta}
          onEdit={onEdit}
          onToggleActive={onToggleActive}
          onDelete={onDelete}
          tableContent={tableEl}
        />
      ) : (
        tableEl
      )}
    </section>
  );
}
