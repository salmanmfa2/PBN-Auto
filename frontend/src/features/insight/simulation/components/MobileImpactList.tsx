import { useMemo, useState } from 'react';
import {
  STATUS_COLORS,
  type StatusKey,
} from '../../../../components/insight/abkMapHelpers';
import { ResponsiveDataView } from '../../../../components/mobile/ResponsiveDataView';
import type {
  AbkMutationImpactedUnit,
  AbkMutationSimulationDetailResponse,
} from '../../../../types';
import { formatGap, type ComputedPair } from '../simulationUtils';

interface MobileImpactListProps {
  detail: AbkMutationSimulationDetailResponse;
  computedImpacted: Array<{ unit: AbkMutationImpactedUnit; metric: ComputedPair }>;
  statusChangedCount: number;
  schemeLabels: Record<StatusKey, string>;
}

export function MobileImpactList({
  detail,
  computedImpacted,
  statusChangedCount,
  schemeLabels,
}: MobileImpactListProps) {
  const [viewMode, setViewMode] = useState<'cards' | 'table'>('cards');
  const [onlyStatusChanged, setOnlyStatusChanged] = useState(false);

  const filtered = useMemo(
    () =>
      onlyStatusChanged
        ? computedImpacted.filter((r) => r.metric.beforeStatus !== r.metric.afterStatus)
        : computedImpacted,
    [computedImpacted, onlyStatusChanged],
  );

  if (!detail.is_finalized) {
    return (
      <div className="rounded-2xl border border-dashed border-slate-700 bg-slate-950/60 px-4 py-10 text-center space-y-2">
        <p className="text-sm font-semibold text-slate-200">Simulasi belum difinalisasi</p>
        <p className="text-xs text-slate-400">
          Ketuk tombol <strong>Finalisasi</strong> di bilah bawah untuk menghitung dampak Sebelum vs Sesudah.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {detail.has_pending_changes && (
        <div className="rounded-xl border border-amber-500/35 bg-amber-500/10 px-3.5 py-2.5 text-xs text-amber-200">
          Menampilkan hasil <strong>finalisasi terakhir</strong>. Ketuk <strong>Finalisasi</strong> untuk memperbarui.
        </div>
      )}

      <div className="grid grid-cols-3 gap-2 text-center">
        <div className="mobile-subcard rounded-xl border border-slate-800 bg-slate-900/75 p-2.5">
          <p className="text-[10px] font-semibold uppercase text-slate-400">Unit</p>
          <p className="mt-0.5 font-mono text-base font-bold text-slate-100">{computedImpacted.length}</p>
        </div>
        <div className="mobile-subcard rounded-xl border border-slate-800 bg-slate-900/75 p-2.5">
          <p className="text-[10px] font-semibold uppercase text-slate-400">Mutasi</p>
          <p className="mt-0.5 font-mono text-base font-bold text-slate-100">{detail.effective_moves_count}</p>
        </div>
        <div className="mobile-subcard rounded-xl border border-sky-500/35 bg-sky-500/10 p-2.5">
          <p className="text-[10px] font-semibold uppercase text-sky-300">Berubah</p>
          <p className="mt-0.5 font-mono text-base font-bold text-sky-200">{statusChangedCount}</p>
        </div>
      </div>

      {statusChangedCount > 0 && (
        <button
          type="button"
          aria-pressed={onlyStatusChanged}
          onClick={() => setOnlyStatusChanged((v) => !v)}
          className={`min-h-[38px] rounded-xl border px-3 py-1.5 text-xs font-semibold transition ${
            onlyStatusChanged
              ? 'border-sky-400 bg-sky-500/20 text-sky-200'
              : 'border-slate-700 bg-slate-900 text-slate-300'
          }`}
        >
          Hanya Status Berubah ({statusChangedCount})
        </button>
      )}

      {filtered.length === 0 ? (
        <p className="py-8 text-center text-xs text-slate-400">
          Tidak ada unit terdampak yang sesuai.
        </p>
      ) : (
        <ResponsiveDataView
          mode={viewMode}
          onChangeMode={setViewMode}
          countLabel={`${filtered.length} unit`}
          cardContent={(
            <div className="space-y-2.5">
              {filtered.map(({ unit, metric }) => {
                const statusChanged = metric.beforeStatus !== metric.afterStatus;
                return (
                  <article
                    key={unit.unit_name}
                    className={`mobile-card space-y-2.5 rounded-2xl border p-3.5 text-xs ${
                      statusChanged
                        ? 'border-sky-500/45 bg-slate-900/85 ring-1 ring-sky-500/25'
                        : 'border-slate-800 bg-slate-900/75'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="font-bold text-slate-100">{unit.unit_name}</p>
                        <p className="mt-0.5 text-[11px] text-slate-400">
                          {[unit.kelas || unit.unit_type, unit.provinsi].filter(Boolean).join(' · ') || '—'}
                        </p>
                      </div>
                      <div className="flex shrink-0 items-center gap-1 font-mono text-[11px]">
                        {metric.incoming > 0 && (
                          <span className="rounded bg-emerald-500/15 px-1.5 py-0.5 text-emerald-300">
                            +{metric.incoming}
                          </span>
                        )}
                        {metric.outgoing > 0 && (
                          <span className="rounded bg-rose-500/15 px-1.5 py-0.5 text-rose-300">
                            -{metric.outgoing}
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-2 rounded-xl border border-slate-800/80 bg-slate-950/60 p-2.5 font-mono">
                      <div>
                        <p className="font-sans text-[10px] uppercase text-slate-400">Sebelum</p>
                        <p className="mt-0.5 font-bold text-slate-200">
                          {metric.beforeBez} / {metric.standard ?? '—'}
                        </p>
                        <p className="text-[11px] text-slate-400">
                          {metric.beforePct !== null ? `${metric.beforePct.toFixed(1)}%` : '—'} ({formatGap(metric.beforeGap)})
                        </p>
                        <span
                          className="mt-1 inline-flex rounded-full px-2 py-0.5 font-sans text-[10px] font-semibold"
                          style={{
                            backgroundColor: `${STATUS_COLORS[metric.beforeStatus]}22`,
                            color: STATUS_COLORS[metric.beforeStatus],
                          }}
                        >
                          {schemeLabels[metric.beforeStatus]}
                        </span>
                      </div>

                      <span className="text-base text-slate-500" aria-hidden="true">→</span>

                      <div className="text-right">
                        <p className="font-sans text-[10px] uppercase text-slate-400">Sesudah</p>
                        <p className="mt-0.5 font-bold text-slate-100">
                          {metric.afterBez} / {metric.standard ?? '—'}
                        </p>
                        <p className="text-[11px] text-slate-400">
                          {metric.afterPct !== null ? `${metric.afterPct.toFixed(1)}%` : '—'} ({formatGap(metric.afterGap)})
                        </p>
                        <span
                          className="mt-1 inline-flex rounded-full px-2 py-0.5 font-sans text-[10px] font-semibold"
                          style={{
                            backgroundColor: `${STATUS_COLORS[metric.afterStatus]}28`,
                            color: STATUS_COLORS[metric.afterStatus],
                          }}
                        >
                          {schemeLabels[metric.afterStatus]}
                        </span>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
          tableContent={(
            <div className="overflow-x-auto rounded-xl border border-slate-800">
              <table className="w-full min-w-[680px] text-left text-xs">
                <thead className="border-b border-slate-800 bg-slate-900/90 text-[11px] uppercase tracking-wider text-slate-400">
                  <tr>
                    <th className="px-3 py-2">Unit Kerja</th>
                    <th className="px-3 py-2 text-center">Mutasi</th>
                    <th className="px-3 py-2 text-right">Sebelum</th>
                    <th className="px-3 py-2 text-right">Sesudah</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/80">
                  {filtered.map(({ unit, metric }) => (
                    <tr key={unit.unit_name}>
                      <td className="px-3 py-2 font-semibold text-slate-100">{unit.unit_name}</td>
                      <td className="px-3 py-2 text-center font-mono">
                        +{metric.incoming} / -{metric.outgoing}
                      </td>
                      <td className="px-3 py-2 text-right font-mono">
                        {metric.beforePct !== null ? `${metric.beforePct.toFixed(1)}%` : '—'} ({formatGap(metric.beforeGap)})
                      </td>
                      <td className="px-3 py-2 text-right font-mono font-bold">
                        {metric.afterPct !== null ? `${metric.afterPct.toFixed(1)}%` : '—'} ({formatGap(metric.afterGap)})
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        />
      )}
    </div>
  );
}
