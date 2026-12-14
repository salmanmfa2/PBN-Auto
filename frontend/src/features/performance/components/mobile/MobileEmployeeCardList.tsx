import { useState, type ReactNode } from 'react';
import { BottomSheet } from '../../../../components/mobile/BottomSheet';
import { ResponsiveDataView } from '../../../../components/mobile/ResponsiveDataView';
import type { PerformanceRecord, PerformanceRecordsResponse } from '../../api/performanceTypes';

interface MobileEmployeeCardListProps {
  recordData: PerformanceRecordsResponse;
  filterDrafts: Record<string, string>;
  hasActiveFilters: boolean;
  canEdit: boolean;
  isLoading: boolean;
  onUpdateFilter: (key: string, value: string) => void;
  onUpdateNumericRange: (key: keyof PerformanceRecord, bound: 'min' | 'max', value: string, range: [number | null, number | null]) => void;
  onClearFilters: () => void;
  onEditRecord: (record: PerformanceRecord) => void;
  onEditCorrection: (record: PerformanceRecord, period: string) => void;
  onPageChange: (nextPage: number) => void;
  tableContent: ReactNode;
}

const fmt = (n: number | null) => (n === null ? '—' : new Intl.NumberFormat('id-ID', { maximumFractionDigits: 2 }).format(n));

export function MobileEmployeeCardList({
  recordData, filterDrafts, hasActiveFilters, canEdit, isLoading,
  onUpdateFilter, onUpdateNumericRange, onClearFilters, onEditRecord, onEditCorrection,
  onPageChange, tableContent,
}: MobileEmployeeCardListProps) {
  const [viewMode, setViewMode] = useState<'cards' | 'table'>('cards');
  const [showFilters, setShowFilters] = useState(false);
  const [expandedNip, setExpandedNip] = useState<string | null>(null);
  const activeCount = Object.values(filterDrafts).filter((v) => v !== '').length;
  const totalPages = Math.max(1, Math.ceil(recordData.total / Math.max(1, recordData.page_size)));

  const selectFields: Array<{ key: keyof PerformanceRecord; label: string }> = [
    { key: 'unit_eselon_ii', label: 'Unit Eselon II' },
    { key: 'eselon', label: 'Eselon' },
    { key: 'formula_used', label: 'Formula Used' },
    { key: 'status', label: 'Status NKP Akhir' },
  ];

  const numericKeys: Array<{ key: keyof PerformanceRecord; label: string }> = [
    { key: 'npk', label: 'NPK' },
    { key: 'nilai_koreksi', label: 'Nilai Koreksi' },
    { key: 'nkp_akhir', label: 'NKP Akhir' },
  ];

  return (
    <div className="mt-4 space-y-3">
      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={() => setShowFilters(true)}
          className="mobile-pill flex min-h-[42px] flex-1 items-center justify-between rounded-xl border border-slate-700 bg-slate-950/75 px-3.5 text-xs font-semibold text-slate-200"
        >
          <span>Filter Pegawai {activeCount > 0 ? `(${activeCount})` : ''}</span>
          <span className="text-sky-300">Atur ▾</span>
        </button>
        {hasActiveFilters && (
          <button
            type="button"
            onClick={onClearFilters}
            className="min-h-[42px] shrink-0 rounded-xl border border-rose-500/40 bg-rose-500/10 px-3 text-xs font-semibold text-rose-200"
          >
            Reset
          </button>
        )}
      </div>

      <ResponsiveDataView
        mode={viewMode}
        onChangeMode={setViewMode}
        countLabel={`${recordData.total.toLocaleString('id-ID')} pegawai`}
        cardContent={
          recordData.records.length === 0 ? (
            <p className="py-8 text-center text-xs text-slate-400">Tidak ada pegawai yang cocok dengan filter.</p>
          ) : (
            <div className="space-y-2.5">
              {recordData.records.map((rec) => {
                const isExpanded = expandedNip === rec.nip;
                return (
                  <article key={rec.nip} className="mobile-card space-y-2.5 rounded-2xl border border-slate-800 bg-slate-950/60 p-3.5 text-xs">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0 flex-1">
                        <p className="font-bold text-slate-100">{rec.nama}</p>
                        <p className="font-mono text-[11px] text-slate-400">{rec.nip}</p>
                        <p className="mt-0.5 truncate text-[11px] text-slate-400">
                          {rec.unit_eselon_ii} · {rec.eselon}
                        </p>
                      </div>
                      <div className="flex shrink-0 flex-col items-end gap-1">
                        <span className="rounded-full border border-sky-500/35 bg-sky-500/15 px-2 py-0.5 text-[10px] font-bold text-sky-200">
                          {rec.status || '—'}
                        </span>
                        <span className="rounded bg-slate-800 px-1.5 py-0.5 font-mono text-[10px] text-slate-300">
                          {rec.formula_used}
                        </span>
                      </div>
                    </div>

                    <div className="grid grid-cols-4 gap-1.5 rounded-xl border border-slate-800/80 bg-slate-900/60 p-2 text-center font-mono">
                      <div>
                        <p className="font-sans text-[10px] text-slate-400">NPK</p>
                        <p className="font-bold text-slate-100">{fmt(rec.npk)}</p>
                      </div>
                      <div>
                        <p className="font-sans text-[10px] text-slate-400">Hitung</p>
                        <p className="font-bold text-slate-200">{fmt(rec.nkp_perhitungan)}</p>
                      </div>
                      <div>
                        <p className="font-sans text-[10px] text-slate-400">Koreksi</p>
                        <p className="font-bold text-amber-300">{fmt(rec.nilai_koreksi)}</p>
                      </div>
                      <div>
                        <p className="font-sans text-[10px] text-slate-400">Akhir</p>
                        <p className="font-bold text-emerald-300">{fmt(rec.nkp_akhir)}</p>
                      </div>
                    </div>

                    {isExpanded && (
                      <div className="grid grid-cols-2 gap-1.5 border-t border-slate-800/70 pt-2 text-[11px] text-slate-300">
                        <span>NHK: <strong className="font-mono">{fmt(rec.nhk)}</strong></span>
                        <span>NKO: <strong className="font-mono">{fmt(rec.nko)}</strong></span>
                        <span>NKP Awal: <strong className="font-mono">{fmt(rec.nkp_awal)}</strong></span>
                        <span>Status Hitung: <strong>{rec.status_nkp_perhitungan}</strong></span>
                      </div>
                    )}

                    <div className="flex items-center justify-between gap-2 pt-0.5">
                      <button type="button" onClick={() => setExpandedNip(isExpanded ? null : rec.nip)} className="text-[11px] font-semibold text-slate-400 hover:text-slate-200">
                        {isExpanded ? 'Ringkas ▴' : 'Rincian ▾'}
                      </button>
                      {canEdit && (
                        <div className="flex items-center gap-1.5">
                          {recordData.period && (
                            <button type="button" onClick={() => onEditCorrection(rec, recordData.period!)} className="min-h-[36px] rounded-lg border border-sky-500/40 bg-sky-500/15 px-2.5 text-[11px] font-semibold text-sky-200">
                              Koreksi
                            </button>
                          )}
                          <button type="button" onClick={() => onEditRecord(rec)} className="min-h-[36px] rounded-lg border border-slate-700 bg-slate-900 px-2.5 text-[11px] font-semibold text-slate-200">
                            Edit
                          </button>
                        </div>
                      )}
                    </div>
                  </article>
                );
              })}

              <div className="flex items-center justify-between gap-2 pt-2 text-xs">
                <button type="button" disabled={recordData.page <= 1 || isLoading} onClick={() => onPageChange(Math.max(1, recordData.page - 1))} className="btn-secondary min-h-[44px] px-3.5 disabled:opacity-45">
                  ‹ Sebelumnya
                </button>
                <span className="font-mono text-slate-400">Hal {recordData.page} / {totalPages}</span>
                <button type="button" disabled={recordData.page * recordData.page_size >= recordData.total || isLoading} onClick={() => onPageChange(recordData.page + 1)} className="btn-secondary min-h-[44px] px-3.5 disabled:opacity-45">
                  Berikutnya ›
                </button>
              </div>
            </div>
          )
        }
        tableContent={tableContent}
      />

      <BottomSheet
        isOpen={showFilters}
        onClose={() => setShowFilters(false)}
        title="Filter Daftar Pegawai"
        footer={(
          <div className="flex items-center gap-2">
            {hasActiveFilters && (
              <button type="button" onClick={onClearFilters} className="min-h-[44px] rounded-xl border border-rose-500/40 bg-rose-500/15 px-4 text-xs font-semibold text-rose-200">
                Reset
              </button>
            )}
            <button type="button" onClick={() => setShowFilters(false)} className="btn-primary min-h-[44px] flex-1 justify-center rounded-xl text-xs font-semibold">
              Terapkan
            </button>
          </div>
        )}
      >
        <div className="space-y-3">
          {selectFields.map(({ key, label }) => {
            const options = recordData.filter_options[key];
            if (!options?.length) return null;
            return (
              <label key={key} className="block text-xs font-semibold text-slate-300">
                {label}
                <select value={filterDrafts[key] ?? ''} onChange={(e) => onUpdateFilter(key, e.target.value)} className="input mt-1.5 w-full py-2">
                  <option value="">Semua</option>
                  {options.map((opt) => <option key={opt} value={opt}>{opt}</option>)}
                </select>
              </label>
            );
          })}
          {numericKeys.map(({ key, label }) => {
            const range = recordData.numeric_ranges[key];
            if (!range || range[0] === null || range[1] === null || range[0] >= range[1]) return null;
            return (
              <div key={key} className="grid grid-cols-2 gap-2">
                <label className="text-xs text-slate-300">
                  Min {label}
                  <input type="number" step="0.01" placeholder={String(range[0])} value={filterDrafts[`${key}__min`] ?? ''} onChange={(e) => onUpdateNumericRange(key, 'min', e.target.value, range)} className="input mt-1 w-full py-2" />
                </label>
                <label className="text-xs text-slate-300">
                  Maks {label}
                  <input type="number" step="0.01" placeholder={String(range[1])} value={filterDrafts[`${key}__max`] ?? ''} onChange={(e) => onUpdateNumericRange(key, 'max', e.target.value, range)} className="input mt-1 w-full py-2" />
                </label>
              </div>
            );
          })}
        </div>
      </BottomSheet>
    </div>
  );
}
