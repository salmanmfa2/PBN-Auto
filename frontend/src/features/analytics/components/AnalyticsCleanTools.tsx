import { useState } from 'react';
import type { CleaningMethodRecommendation } from '../../../types';
import { AUTO_CLEAN_OPTIONS } from '../constants';
import { ActionTooltip } from './ActionTooltip';

interface AnalyticsCleanToolsProps {
  canEditAnalytics: boolean;
  isBusy: boolean;
  activeAutoCleanMode: string | null;
  autoCleanMode: string;
  onChangeAutoCleanMode: (mode: string) => void;
  isApplicableCleanMode: boolean;
  onApplyAutoClean: (mode: string) => void;
  recommendationStatus: 'idle' | 'checking' | 'done' | 'error';
  recommendationError: string | null;
  cleaningRecommendation: CleaningMethodRecommendation | null;
  onDeleteRows: (mode: 'first' | 'last' | 'custom', count?: number, customRow?: number) => void;
  onUseFirstRowAsHeader: () => void;
}

export function AnalyticsCleanTools({
  canEditAnalytics,
  isBusy,
  activeAutoCleanMode,
  autoCleanMode,
  onChangeAutoCleanMode,
  isApplicableCleanMode,
  onApplyAutoClean,
  recommendationStatus,
  recommendationError,
  cleaningRecommendation,
  onDeleteRows,
  onUseFirstRowAsHeader,
}: AnalyticsCleanToolsProps) {
  const [firstCount, setFirstCount] = useState('');
  const [lastCount, setLastCount] = useState('');
  const [customRow, setCustomRow] = useState('');

  const parsedFirst = Number(firstCount);
  const parsedLast = Number(lastCount);
  const parsedCustom = Number(customRow);

  return (
    <>
      <section className="ana-panel rounded-2xl border border-slate-800 bg-slate-950/60 p-4">
        <div className="mb-3 flex items-center justify-between">
          <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
            Auto Clean Pipeline
          </p>
          {activeAutoCleanMode && (
            <span className="rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2 py-0.5 text-[10px] font-semibold text-emerald-300">
              Applied
            </span>
          )}
        </div>

        {recommendationStatus === 'checking' && (
          <p className="mb-3 rounded-xl border border-slate-800 bg-slate-900/70 px-3 py-2 text-xs text-slate-400">
            Memeriksa format sheet terhadap template cleaning…
          </p>
        )}

        {recommendationStatus === 'error' && (
          <p role="alert" className="mb-3 rounded-xl border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs text-rose-300">
            Format cleaning tidak dapat diverifikasi: {recommendationError}
          </p>
        )}

        {recommendationStatus === 'done' && cleaningRecommendation && (
          <div className="mb-3 rounded-xl border border-sky-500/35 bg-sky-500/10 p-3">
            {cleaningRecommendation.recommended_mode ? (
              <>
                <div className="flex items-center gap-1.5 text-xs font-bold text-sky-200">
                  <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="size-3.5 shrink-0 text-sky-400">
                    <path d="m12 3 1.9 5.8L20 11l-6.1 2.2L12 19l-1.9-5.8L4 11l6.1-2.2L12 3Z" />
                  </svg>
                  <span>Rekomendasi: {cleaningRecommendation.recommended_mode}</span>
                </div>
                <p className="mt-1 text-xs leading-relaxed text-slate-300">
                  {cleaningRecommendation.reason}
                </p>
                <button
                  type="button"
                  disabled={!canEditAnalytics}
                  onClick={() => {
                    const recommended = cleaningRecommendation.recommended_mode;
                    if (recommended) onChangeAutoCleanMode(recommended);
                  }}
                  className="mt-2.5 inline-flex items-center gap-1 rounded-lg bg-sky-500 px-2.5 py-1.5 text-xs font-semibold text-white transition hover:bg-sky-400 disabled:opacity-50"
                >
                  Pilih rekomendasi
                </button>
              </>
            ) : (
              <>
                <p className="text-xs font-semibold text-amber-200">
                  Tidak ada rekomendasi metode tunggal
                </p>
                <p className="mt-1 text-xs leading-relaxed text-slate-300">
                  {cleaningRecommendation.reason}
                </p>
              </>
            )}
          </div>
        )}

        <div className="flex items-center gap-2">
          <select
            aria-label="Metode Auto Clean"
            value={autoCleanMode}
            disabled={!canEditAnalytics}
            onChange={(e) => onChangeAutoCleanMode(e.target.value)}
            className="input min-w-0 flex-1 py-2 text-xs font-medium"
          >
            {AUTO_CLEAN_OPTIONS.map((option) => (
              <option key={option} value={option}>
                {option}
              </option>
            ))}
          </select>
          <button
            type="button"
            aria-label="Apply selected cleaning method"
            title="Apply selected cleaning method"
            disabled={!canEditAnalytics || isBusy || !isApplicableCleanMode}
            onClick={() => onApplyAutoClean(autoCleanMode)}
            className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-xl bg-sky-500 px-3 text-xs font-semibold text-white shadow-xs transition hover:bg-sky-400 focus:outline-none focus:ring-2 focus:ring-brand-300 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <svg className="size-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
            </svg>
            <span>Terapkan</span>
          </button>
        </div>
      </section>

      <section className="ana-panel rounded-2xl border border-slate-800 bg-slate-950/60 p-4">
        <p className="mb-3 text-[11px] font-bold uppercase tracking-wider text-slate-400">
          Row Manipulation
        </p>
        <div className="space-y-3">
          <div className="space-y-2">
            <div className="flex gap-2">
              <input
                type="number"
                min={1}
                placeholder="Jumlah"
                aria-label="Jumlah baris awal yang dihapus"
                value={firstCount}
                disabled={!canEditAnalytics}
                onChange={(e) => setFirstCount(e.target.value)}
                className="input w-24 shrink-0 py-1.5 font-mono text-xs"
              />
              <button
                type="button"
                disabled={!canEditAnalytics || isBusy || !firstCount || parsedFirst < 1}
                onClick={() => onDeleteRows('first', parsedFirst)}
                className="flex-1 rounded-xl border border-slate-700 bg-slate-900 px-3 py-1.5 text-xs font-semibold text-slate-200 transition hover:border-rose-500/40 hover:bg-rose-500/10 hover:text-rose-200 disabled:cursor-not-allowed disabled:opacity-45"
              >
                Delete first
              </button>
            </div>

            <div className="flex gap-2">
              <input
                type="number"
                min={1}
                placeholder="Jumlah"
                aria-label="Jumlah baris akhir yang dihapus"
                value={lastCount}
                disabled={!canEditAnalytics}
                onChange={(e) => setLastCount(e.target.value)}
                className="input w-24 shrink-0 py-1.5 font-mono text-xs"
              />
              <button
                type="button"
                disabled={!canEditAnalytics || isBusy || !lastCount || parsedLast < 1}
                onClick={() => onDeleteRows('last', parsedLast)}
                className="flex-1 rounded-xl border border-slate-700 bg-slate-900 px-3 py-1.5 text-xs font-semibold text-slate-200 transition hover:border-rose-500/40 hover:bg-rose-500/10 hover:text-rose-200 disabled:cursor-not-allowed disabled:opacity-45"
              >
                Delete last
              </button>
            </div>

            <div className="flex gap-2">
              <input
                type="number"
                min={1}
                placeholder="Baris #"
                aria-label="Nomor baris yang dihapus"
                value={customRow}
                disabled={!canEditAnalytics}
                onChange={(e) => setCustomRow(e.target.value)}
                className="input w-24 shrink-0 py-1.5 font-mono text-xs"
              />
              <button
                type="button"
                disabled={!canEditAnalytics || isBusy || !customRow || parsedCustom < 1}
                onClick={() => onDeleteRows('custom', undefined, parsedCustom)}
                className="flex-1 rounded-xl border border-slate-700 bg-slate-900 px-3 py-1.5 text-xs font-semibold text-slate-200 transition hover:border-rose-500/40 hover:bg-rose-500/10 hover:text-rose-200 disabled:cursor-not-allowed disabled:opacity-45"
              >
                Delete row
              </button>
            </div>
          </div>

          <div className="border-t border-slate-800/80 pt-3">
            <ActionTooltip label="Jadikan baris pertama sebagai header kolom">
              <button
                type="button"
                aria-label="Make the first row the column headers"
                title="Make the first row the column headers"
                disabled={!canEditAnalytics || isBusy}
                onClick={onUseFirstRowAsHeader}
                className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl border border-brand-500/35 bg-brand-500/15 px-3 py-2 text-xs font-semibold text-brand-200 transition hover:bg-brand-500/25 disabled:cursor-not-allowed disabled:opacity-50"
              >
                <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className="size-3.5">
                  <path d="M12 19V5m0 0-5 5m5-5 5 5" />
                </svg>
                <span>Use first row as header</span>
              </button>
            </ActionTooltip>
          </div>
        </div>
      </section>
    </>
  );
}
