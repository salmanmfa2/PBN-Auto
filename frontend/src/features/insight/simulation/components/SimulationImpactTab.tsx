import { STATUS_COLORS } from '../../../../components/insight/abkMapHelpers';
import { formatGap } from '../simulationUtils';
import type { MutationSimulationController } from '../useMutationSimulation';

interface SimulationImpactTabProps {
  sim: MutationSimulationController;
}

export function SimulationImpactTab({ sim }: SimulationImpactTabProps) {
  const { detail, computedImpacted, statusChangedCount, schemeLabels } = sim;

  if (!detail) return null;

  return (
    <div className="rounded-2xl border border-slate-800 bg-slate-950/60 p-4 space-y-3">
      {!detail.is_finalized ? (
        <div className="rounded-xl border border-dashed border-slate-700 py-8 px-4 text-center space-y-2">
          <p className="text-sm font-semibold text-slate-200">
            Simulasi belum difinalisasi
          </p>
          <p className="text-xs text-slate-400">
            Klik tombol <strong>Finalisasi</strong> di bagian atas untuk menghitung dampak bezetting Sebelum vs Sesudah pada unit terdampak.
          </p>
        </div>
      ) : (
        <>
          {detail.has_pending_changes && (
            <div className="rounded-xl border border-amber-500/35 bg-amber-500/10 px-3.5 py-2 text-xs text-amber-200">
              Tabel ini menampilkan hasil dari <strong>finalisasi terakhir</strong>. Terdapat perubahan draft yang belum difinalisasi—klik <strong>Finalisasi</strong> untuk memperbarui.
            </div>
          )}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h4 className="text-xs font-bold uppercase tracking-wider text-slate-200">
                Ringkasan Dampak Unit Terdampak (Sebelum vs Sesudah)
              </h4>
              <p className="mt-0.5 text-[11px] text-slate-400">
                Hanya menampilkan unit asal dan unit tujuan dari versi finalisasi terakhir.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2 text-[11px]">
              <span className="rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1 text-slate-200">
                Unit terdampak: <strong className="font-mono">{computedImpacted.length}</strong>
              </span>
              <span className="rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1 text-slate-200">
                Mutasi efektif: <strong className="font-mono">{detail.effective_moves_count}</strong>
              </span>
              <span className="rounded-lg border border-sky-500/35 bg-sky-500/10 px-2.5 py-1 text-sky-200">
                Status berubah: <strong className="font-mono">{statusChangedCount}</strong>
              </span>
            </div>
          </div>

          {computedImpacted.length === 0 ? (
            <p className="py-6 text-center text-xs text-slate-400">
              Tidak ada unit terdampak pada versi finalisasi terakhir.
            </p>
          ) : (
            <div className="overflow-x-auto rounded-xl border border-slate-800">
              <table className="w-full min-w-[780px] text-left text-xs">
                <thead className="border-b border-slate-800 bg-slate-900/90 text-[11px] uppercase tracking-wider text-slate-400">
                  <tr>
                    <th className="px-3 py-2.5">Unit Kerja</th>
                    <th className="px-3 py-2.5 text-center">Mutasi</th>
                    <th className="px-3 py-2.5 text-right">Standar</th>
                    <th className="px-3 py-2.5 text-right">Sebelum</th>
                    <th className="px-3 py-2.5 text-right">Sesudah</th>
                    <th className="px-3 py-2.5">Perubahan Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/80">
                  {computedImpacted.map(({ unit, metric }) => {
                    const statusChanged = metric.beforeStatus !== metric.afterStatus;
                    return (
                      <tr key={unit.unit_name} className="hover:bg-slate-900/50">
                        <td className="px-3 py-2.5">
                          <div className="font-semibold text-slate-100">{unit.unit_name}</div>
                          <div className="text-[11px] text-slate-400">
                            {[unit.kelas || unit.unit_type, unit.provinsi].filter(Boolean).join(' · ') || '—'}
                          </div>
                        </td>
                        <td className="px-3 py-2.5 text-center font-mono">
                          <div className="inline-flex items-center gap-1.5">
                            {metric.incoming > 0 && (
                              <span className="rounded bg-emerald-500/15 px-1.5 py-0.5 text-[11px] text-emerald-300">
                                +{metric.incoming}
                              </span>
                            )}
                            {metric.outgoing > 0 && (
                              <span className="rounded bg-rose-500/15 px-1.5 py-0.5 text-[11px] text-rose-300">
                                -{metric.outgoing}
                              </span>
                            )}
                            {metric.incoming === 0 && metric.outgoing === 0 && (
                              <span className="text-slate-500">0</span>
                            )}
                          </div>
                        </td>
                        <td className="px-3 py-2.5 text-right font-mono text-slate-300">
                          {metric.standard ?? '—'}
                        </td>
                        <td className="px-3 py-2.5 text-right font-mono">
                          <div className="font-semibold text-slate-200">{metric.beforeBez}</div>
                          <div className="text-[11px] text-slate-400">
                            {metric.beforePct !== null ? `${metric.beforePct.toFixed(1)}%` : '—'} ({formatGap(metric.beforeGap)})
                          </div>
                        </td>
                        <td className="px-3 py-2.5 text-right font-mono">
                          <div className="font-bold text-slate-100">
                            {metric.afterBez}{' '}
                            {metric.net !== 0 && (
                              <span className={metric.net > 0 ? 'text-emerald-300' : 'text-rose-300'}>
                                ({metric.net > 0 ? `+${metric.net}` : metric.net})
                              </span>
                            )}
                          </div>
                          <div className="text-[11px] text-slate-400">
                            {metric.afterPct !== null ? `${metric.afterPct.toFixed(1)}%` : '—'} ({formatGap(metric.afterGap)})
                          </div>
                        </td>
                        <td className="px-3 py-2.5">
                          <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
                            <span
                              className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 font-semibold"
                              style={{
                                backgroundColor: `${STATUS_COLORS[metric.beforeStatus]}22`,
                                color: STATUS_COLORS[metric.beforeStatus],
                              }}
                            >
                              {schemeLabels[metric.beforeStatus]}
                            </span>
                            {statusChanged && (
                              <>
                                <span className="text-slate-400">→</span>
                                <span
                                  className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 font-semibold ring-1 ring-inset"
                                  style={{
                                    backgroundColor: `${STATUS_COLORS[metric.afterStatus]}28`,
                                    color: STATUS_COLORS[metric.afterStatus],
                                  }}
                                >
                                  {schemeLabels[metric.afterStatus]}
                                </span>
                              </>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </>
      )}
    </div>
  );
}
