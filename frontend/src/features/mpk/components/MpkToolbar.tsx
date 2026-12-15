import type { RefObject } from 'react';
import type { MpkDocumentStatusFilter } from '../../../types';
import { clusterBadge, STATUS_TABS } from '../utils/mpkHelpers';

interface MpkToolbarProps {
  statusFilter: MpkDocumentStatusFilter;
  onStatusChange: (status: MpkDocumentStatusFilter) => void;
  recordsCount: number;
  total: number;
  searchQuery: string;
  onSearchChange: (value: string) => void;
  searchInputRef: RefObject<HTMLInputElement | null>;
  clusterFilter: string;
  onClusterChange: (value: string) => void;
  clusterOptions: string[];
  quickClusterPills: string[];
  hasActiveFilters: boolean;
  onResetFilters: () => void;
}

export function MpkToolbar({
  statusFilter,
  onStatusChange,
  recordsCount,
  total,
  searchQuery,
  onSearchChange,
  searchInputRef,
  clusterFilter,
  onClusterChange,
  clusterOptions,
  quickClusterPills,
  hasActiveFilters,
  onResetFilters,
}: MpkToolbarProps) {
  return (
    <>
      <div className="flex flex-col justify-between gap-4 border-b border-slate-800 px-5 py-4 xl:flex-row xl:items-center">
        <div className="flex flex-wrap items-center gap-3">
          <div className="mpk-subpanel inline-flex rounded-xl border border-slate-800 bg-slate-950/60 p-1" role="tablist" aria-label="Filter status dokumen">
            {STATUS_TABS.map((tab) => {
              const active = statusFilter === tab.value;
              return (
                <button
                  key={tab.value}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => onStatusChange(tab.value)}
                  className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold transition ${
                    active
                      ? 'bg-sky-500 text-white shadow-xs'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>

          <span className="text-xs text-slate-400">
            Menampilkan <strong className="font-semibold text-slate-200">{recordsCount}</strong> dari{' '}
            <strong className="font-semibold text-slate-200">{total}</strong> versi
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="relative w-full sm:w-80">
            <svg
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
              strokeWidth={1.8}
              aria-hidden="true"
            >
              <circle cx="11" cy="11" r="7" />
              <path strokeLinecap="round" d="M20 20l-4-4" />
            </svg>
            <input
              ref={searchInputRef}
              type="search"
              value={searchQuery}
              onChange={(event) => onSearchChange(event.target.value)}
              placeholder="Cari nama, deskripsi, atau tautan..."
              className="input h-9.5 pl-9 pr-14"
            />
            {searchQuery ? (
              <button
                type="button"
                onClick={() => onSearchChange('')}
                aria-label="Hapus pencarian"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded px-1.5 py-0.5 text-xs text-slate-400 hover:bg-slate-800 hover:text-slate-200"
              >
                ×
              </button>
            ) : (
              <kbd className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 rounded border border-slate-700 bg-slate-800 px-1.5 py-0.5 font-mono text-[10px] text-slate-400">
                /
              </kbd>
            )}
          </div>

          <select
            value={clusterFilter}
            onChange={(event) => onClusterChange(event.target.value)}
            className="input h-9.5 w-full sm:w-44"
            aria-label="Filter cluster"
          >
            <option value="">Semua Cluster</option>
            {clusterOptions.map((cluster) => (
              <option key={cluster} value={cluster}>{cluster}</option>
            ))}
          </select>

          {hasActiveFilters && (
            <button
              type="button"
              onClick={onResetFilters}
              className="btn-ghost h-9.5 border border-slate-700/80 px-3 text-xs"
            >
              Reset
            </button>
          )}
        </div>
      </div>

      <div className="mpk-subpanel no-scrollbar flex items-center gap-2 overflow-x-auto border-b border-slate-800 bg-slate-950/35 px-4 py-2.5 sm:px-5">
        <span className="shrink-0 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
          Cluster:
        </span>
        <button
          type="button"
          onClick={() => onClusterChange('')}
          className={`shrink-0 rounded-full border px-3 py-1 text-xs font-medium transition ${
            clusterFilter === ''
              ? 'border-sky-400/50 bg-sky-500/15 text-sky-300'
              : 'border-slate-700/70 bg-slate-900/60 text-slate-400 hover:border-slate-600 hover:text-slate-200'
          }`}
        >
          Semua
        </button>
        {quickClusterPills.map((cluster) => {
          const isSelected = clusterFilter.toLocaleLowerCase('id') === cluster.toLocaleLowerCase('id');
          return (
            <button
              key={cluster}
              type="button"
              onClick={() => onClusterChange(isSelected ? '' : cluster)}
              className={`shrink-0 rounded-full border px-3 py-1 text-xs font-medium transition ${
                isSelected
                  ? clusterBadge(cluster)
                  : 'border-slate-700/70 bg-slate-900/60 text-slate-400 hover:border-slate-600 hover:text-slate-200'
              }`}
            >
              {cluster}
            </button>
          );
        })}
      </div>
    </>
  );
}
