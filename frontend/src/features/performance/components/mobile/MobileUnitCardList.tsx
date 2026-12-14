import { useState, type ReactNode } from 'react';
import { BottomSheet } from '../../../../components/mobile/BottomSheet';
import { ResponsiveDataView } from '../../../../components/mobile/ResponsiveDataView';
import type { PerformanceUnitMetrics, PerformanceUnitSummary } from '../../api/performanceTypes';

interface MobileUnitCardListProps {
  units: PerformanceUnitSummary[];
  eselonOptions: string[];
  selectedEselon: string[];
  onChangeEselon: (next: string[]) => void;
  unitSearch: string;
  onChangeSearch: (value: string) => void;
  sortKey: string;
  onChangeSortKey: (key: string) => void;
  hasPreviousPeriod: boolean;
  isExpanded: (key: string) => boolean;
  onToggleExpand: (key: string) => void;
  onCompareUnit: (target: { label: string; unitEselonII: string; unitEselonIII?: string; unitEselonIV?: string }) => void;
  onExportExcel: () => void;
  exportBusy: boolean;
  tableContent: ReactNode;
}

const fmt = (n: number | null) => (n === null ? '—' : new Intl.NumberFormat('id-ID', { maximumFractionDigits: 2 }).format(n));

function UnitCardMetrics({ metrics }: { metrics: PerformanceUnitMetrics }) {
  const corrPct = metrics.employee_count > 0 ? (metrics.correction.count / metrics.employee_count) * 100 : 0;
  return (
    <div className="grid grid-cols-2 gap-2 font-mono text-xs">
      <div className="mobile-subcard rounded-lg border border-slate-800/80 bg-slate-950/60 p-2">
        <p className="font-sans text-[10px] text-slate-400">Rata-rata NPK</p>
        <p className="mt-0.5 font-bold text-slate-100">{fmt(metrics.average_npk)}</p>
      </div>
      <div className="mobile-subcard rounded-lg border border-slate-800/80 bg-slate-950/60 p-2">
        <p className="font-sans text-[10px] text-slate-400">NPK Maksimal</p>
        <p className="mt-0.5 font-bold text-sky-300">{fmt(metrics.npk_maksimal_percentage)}% ({metrics.npk_maksimal_count})</p>
      </div>
      <div className="mobile-subcard rounded-lg border border-slate-800/80 bg-slate-950/60 p-2">
        <p className="font-sans text-[10px] text-slate-400">Koreksi</p>
        <p className="mt-0.5 font-bold text-slate-200">{fmt(corrPct)}% ({metrics.correction.count})</p>
      </div>
      <div className="mobile-subcard rounded-lg border border-slate-800/80 bg-slate-950/60 p-2">
        <p className="font-sans text-[10px] text-slate-400">NKP Akhir S. Ist.</p>
        <p className="mt-0.5 font-bold text-emerald-300">{metrics.nkp_akhir_sangat_istimewa_count} ({fmt(metrics.nkp_akhir_sangat_istimewa_percentage)}%)</p>
      </div>
    </div>
  );
}

export function MobileUnitCardList({
  units, eselonOptions, selectedEselon, onChangeEselon, unitSearch, onChangeSearch,
  sortKey, onChangeSortKey, hasPreviousPeriod, isExpanded, onToggleExpand,
  onCompareUnit, onExportExcel, exportBusy, tableContent,
}: MobileUnitCardListProps) {
  const [viewMode, setViewMode] = useState<'cards' | 'table'>('cards');
  const [showEselonSheet, setShowEselonSheet] = useState(false);

  return (
    <div className="mt-4 space-y-3">
      <div className="flex flex-col gap-2">
        <input
          type="search"
          value={unitSearch}
          onChange={(e) => onChangeSearch(e.target.value)}
          placeholder="Cari unit Eselon II, III, atau IV…"
          aria-label="Cari unit Eselon II, III, atau IV"
          className="input w-full py-2 text-xs"
        />
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setShowEselonSheet(true)}
            className="mobile-pill min-h-[40px] flex-1 rounded-xl border border-slate-700 bg-slate-950/75 px-3 text-left text-xs font-semibold text-slate-200"
          >
            Eselon {selectedEselon.length > 0 ? `(${selectedEselon.length})` : '(Semua)'} ▾
          </button>
          <select
            aria-label="Urutkan unit"
            value={sortKey}
            onChange={(e) => onChangeSortKey(e.target.value)}
            className="input min-h-[40px] flex-1 py-1.5 text-xs"
          >
            <option value="">Urutan Default</option>
            <option value="statusGap">Gap Status</option>
            <option value="npkMaximalPercentage">NPK Maks (%)</option>
            <option value="averageNpk">Rata-rata NPK</option>
            <option value="employeeCount">Jumlah Pegawai</option>
          </select>
          <button
            type="button"
            disabled={exportBusy}
            onClick={onExportExcel}
            className="mobile-pill min-h-[40px] shrink-0 rounded-xl border border-emerald-500/40 bg-emerald-500/15 px-3 text-xs font-semibold text-emerald-200 disabled:opacity-45"
          >
            {exportBusy ? '…' : 'Excel'}
          </button>
        </div>
      </div>

      <ResponsiveDataView
        mode={viewMode}
        onChangeMode={setViewMode}
        countLabel={`${units.length} unit`}
        cardContent={
          units.length === 0 ? (
            <p className="py-8 text-center text-xs text-slate-400">Tidak ada unit yang cocok dengan pencarian.</p>
          ) : (
            <div className="space-y-3">
              {units.map((unit) => {
                const unitKey = JSON.stringify([unit.label]);
                const expanded = isExpanded(unitKey);
                const gapColor = unit.status_gap_count > 0 ? 'bg-emerald-500/15 text-emerald-300' : unit.status_gap_count < 0 ? 'bg-rose-500/15 text-rose-300' : 'bg-slate-800 text-slate-300';
                return (
                  <article key={unitKey} className="mobile-card space-y-2.5 rounded-2xl border border-slate-800 bg-slate-950/60 p-3.5">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0 flex-1">
                        <h3 className="text-xs font-bold leading-snug text-slate-100">{unit.label}</h3>
                        <p className="mt-0.5 text-[11px] text-slate-400">{unit.employee_count.toLocaleString('id-ID')} pegawai</p>
                      </div>
                      <span className={`shrink-0 rounded-full px-2 py-0.5 font-mono text-[10px] font-bold ${gapColor}`}>
                        Gap {unit.status_gap_count > 0 ? `+${unit.status_gap_count}` : unit.status_gap_count}
                      </span>
                    </div>

                    <UnitCardMetrics metrics={unit} />

                    <div className="flex items-center gap-2 pt-1">
                      {unit.children.length > 0 && (
                        <button
                          type="button"
                          onClick={() => onToggleExpand(unitKey)}
                          className="min-h-[38px] flex-1 rounded-xl border border-slate-700 bg-slate-900 px-3 text-xs font-semibold text-sky-300"
                        >
                          {expanded ? `Tutup Es. III (${unit.children.length})` : `Drilldown Es. III (${unit.children.length})`}
                        </button>
                      )}
                      {hasPreviousPeriod && (
                        <button
                          type="button"
                          onClick={() => onCompareUnit({ label: unit.label, unitEselonII: unit.label })}
                          className="min-h-[38px] rounded-xl border border-sky-500/40 bg-sky-500/15 px-3 text-xs font-semibold text-sky-200"
                        >
                          Bandingkan
                        </button>
                      )}
                    </div>

                    {expanded && unit.children.length > 0 && (
                      <div className="space-y-2 border-t border-slate-800 pt-2.5 pl-2">
                        {unit.children.map((child) => {
                          const childKey = JSON.stringify([unit.label, child.label]);
                          const childExpanded = isExpanded(childKey);
                          return (
                            <div key={childKey} className="mobile-subcard space-y-1.5 rounded-xl border border-slate-800 bg-slate-900/70 p-2.5 text-xs">
                              <div className="flex items-center justify-between gap-2">
                                <span className="font-semibold text-slate-200">{child.label}</span>
                                <span className="font-mono text-[11px] text-slate-400">{child.employee_count} peg</span>
                              </div>
                              <div className="flex flex-wrap gap-x-3 gap-y-1 font-mono text-[11px] text-slate-300">
                                <span>NPK: {fmt(child.average_npk)}</span>
                                <span>S.Ist: {child.nkp_akhir_sangat_istimewa_count}</span>
                                <span>Gap: {child.status_gap_count > 0 ? `+${child.status_gap_count}` : child.status_gap_count}</span>
                              </div>
                              {child.children.length > 0 && (
                                <button
                                  type="button"
                                  onClick={() => onToggleExpand(childKey)}
                                  className="text-[11px] font-semibold text-sky-300"
                                >
                                  {childExpanded ? 'Sembunyikan Es. IV ▴' : `Lihat Es. IV (${child.children.length}) ▾`}
                                </button>
                              )}
                              {childExpanded && child.children.map((gc) => (
                                <div key={gc.label} className="rounded-lg border border-slate-800/70 bg-slate-950/60 px-2.5 py-1.5 text-[11px]">
                                  <p className="font-medium text-slate-300">└ {gc.label}</p>
                                  <p className="font-mono text-slate-400">{gc.employee_count} peg · NPK {fmt(gc.average_npk)} · S.Ist {gc.nkp_akhir_sangat_istimewa_count}</p>
                                </div>
                              ))}
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </article>
                );
              })}
            </div>
          )
        }
        tableContent={tableContent}
      />

      <BottomSheet isOpen={showEselonSheet} onClose={() => setShowEselonSheet(false)} title="Filter Eselon">
        <div className="space-y-1.5">
          {eselonOptions.map((opt) => {
            const checked = selectedEselon.includes(opt);
            return (
              <label key={opt} className="flex min-h-[40px] items-center gap-2.5 px-1 text-xs text-slate-200">
                <input
                  type="checkbox"
                  checked={checked}
                  onChange={(e) =>
                    onChangeEselon(e.target.checked ? [...selectedEselon, opt] : selectedEselon.filter((v) => v !== opt))
                  }
                  className="h-4 w-4 accent-sky-500"
                />
                <span>{opt}</span>
              </label>
            );
          })}
        </div>
      </BottomSheet>
    </div>
  );
}
