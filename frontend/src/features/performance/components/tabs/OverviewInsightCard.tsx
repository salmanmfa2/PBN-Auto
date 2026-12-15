import { Spinner } from '../../../../components/Spinner';
import type { PerformanceInsight } from '../../api/performanceTypes';
import { formatUploadDate } from '../../utils/performanceFormatters';

interface OverviewInsightCardProps {
  insight: PerformanceInsight | null;
  insightDraft: string;
  insightLoading: boolean;
  insightBusy: boolean;
  insightError: string | null;
  insightNotice: string | null;
  canEdit: boolean;
  onChangeDraft: (value: string) => void;
  onSave: () => void;
}

export function OverviewInsightCard({
  insight,
  insightDraft,
  insightLoading,
  insightBusy,
  insightError,
  insightNotice,
  canEdit,
  onChangeDraft,
  onSave,
}: OverviewInsightCardProps) {
  return (
    <section className="perf-subcard mt-6 rounded-2xl border border-slate-700/80 bg-slate-950/45 p-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="text-sm font-bold">Catatan & Insight Pimpinan</h3>
          {insight?.updated_at && (
            <p className="mt-0.5 text-xs text-slate-400">
              Terakhir diperbarui {formatUploadDate(insight.updated_at)}
              {insight.updated_by_name ? ` oleh ${insight.updated_by_name}` : ''}
            </p>
          )}
        </div>
        {canEdit && (
          <button
            type="button"
            onClick={onSave}
            disabled={insightLoading || insightBusy || insightDraft === insight?.content}
            className="btn-primary disabled:opacity-50"
          >
            {insightBusy ? <Spinner size="sm" label="Menyimpan…" /> : 'Simpan Insight'}
          </button>
        )}
      </div>
      {insightError && (
        <p role="alert" className="mt-3 break-words text-sm text-rose-300">{insightError}</p>
      )}
      {insightNotice && (
        <p role="status" className="mt-3 text-sm text-emerald-300">{insightNotice}</p>
      )}
      {canEdit ? (
        <textarea
          value={insightDraft}
          onChange={(event) => onChangeDraft(event.target.value)}
          disabled={insightLoading || insightBusy}
          maxLength={10000}
          rows={5}
          className="input mt-3 min-h-32 resize-y leading-relaxed"
          placeholder="Tulis insight atau catatan evaluasi untuk seluruh pengguna…"
        />
      ) : (
        <p className="perf-subpanel mt-3 min-h-16 whitespace-pre-wrap rounded-xl border border-slate-800 bg-slate-900/50 p-4 text-sm leading-relaxed text-slate-200">
          {insightLoading ? 'Memuat insight…' : insight?.content || 'Belum ada insight.'}
        </p>
      )}
    </section>
  );
}
