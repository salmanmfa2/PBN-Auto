import { Spinner } from '../../../components/Spinner';
import type {
  PerformanceCorrectionSourceYear,
  PerformanceCorrectionSyncPreview,
} from '../api/performanceTypes';
import { EprideSyncPreviewBox } from './EprideSyncPreviewBox';

interface EprideCorrectionSyncPanelProps {
  analysisPeriod: string | undefined;
  action: 'checking' | 'syncing' | null;
  error: string | null;
  notice: string | null;
  sourcePeriods: PerformanceCorrectionSourceYear[];
  sourcePeriodsLoading: boolean;
  sourcePeriodsError: string | null;
  sourceYear: number | null;
  sourceTw: number | null;
  availableSourceTws: number[];
  preview: PerformanceCorrectionSyncPreview | null;
  previewMatchesSelection: boolean;
  conflictResolutions: Record<string, string>;
  unresolvedConflicts: number;
  hideMatchedScores: boolean;
  onChangeYear: (year: number | null) => void;
  onChangeTw: (tw: number | null) => void;
  onAcceptAll: () => void;
  onIgnoreAll: () => void;
  onToggleHideMatched: () => void;
  onResolveConflict: (nip: string, value: string) => void;
  onCheck: () => void;
  onSync: () => void;
}

export function EprideCorrectionSyncPanel({
  analysisPeriod,
  action,
  error,
  notice,
  sourcePeriods,
  sourcePeriodsLoading,
  sourcePeriodsError,
  sourceYear,
  sourceTw,
  availableSourceTws,
  preview,
  previewMatchesSelection,
  conflictResolutions,
  unresolvedConflicts,
  hideMatchedScores,
  onChangeYear,
  onChangeTw,
  onAcceptAll,
  onIgnoreAll,
  onToggleHideMatched,
  onResolveConflict,
  onCheck,
  onSync,
}: EprideCorrectionSyncPanelProps) {
  return (
    <div className="perf-subcard rounded-2xl border border-slate-700/80 bg-slate-950/40 p-5">
      <h3 className="text-base font-semibold">Sinkronkan Koreksi dari EPRIDE</h3>
      <p className="mt-1 text-xs leading-relaxed text-slate-400">
        Dataset tujuan: <span className="font-semibold text-slate-200">{analysisPeriod ?? 'belum ada dataset'}</span>. Pilih tahun dan TW sumber EPRIDE secara terpisah.
        Hanya form terkirim dengan <code className="font-mono text-sky-300">idUnit</code> 13 digit yang dipakai; nilai NULL menjadi 0. Nilai di luar -20 sampai 20 menghentikan sinkronisasi.
        Konflik nilai nonzero harus dipilih manual. NIP dataset yang tidak ditemukan akan diberi koreksi 0; tanpa sinkronisasi, nilai CSV tetap digunakan.
      </p>
      {error && <p role="alert" className="mt-3 break-words text-sm text-rose-300">{error}</p>}
      {notice && <p role="status" className="mt-3 break-words text-sm text-emerald-300">{notice}</p>}
      {sourcePeriodsError && (
        <p role="alert" className="mt-3 break-words text-sm text-rose-300">
          Tidak dapat memuat periode sumber EPRIDE: {sourcePeriodsError}
        </p>
      )}
      {sourcePeriodsLoading && (
        <p role="status" className="mt-3 text-sm text-slate-400">
          <Spinner size="sm" label="Memuat periode sumber EPRIDE…" />
        </p>
      )}
      {!sourcePeriodsLoading && !sourcePeriodsError && sourcePeriods.length === 0 && (
        <p role="status" className="mt-3 text-sm text-amber-300">
          Belum ada form EPRIDE terkirim dengan idUnit 13 digit.
        </p>
      )}
      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400">
          Tahun Sumber EPRIDE
          <select
            value={sourceYear ?? ''}
            onChange={(event) => onChangeYear(event.target.value ? Number(event.target.value) : null)}
            disabled={sourcePeriodsLoading || sourcePeriods.length === 0}
            className="input mt-1.5 normal-case disabled:opacity-50"
          >
            <option value="">Pilih tahun</option>
            {sourcePeriods.map((sourcePeriod) => (
              <option key={sourcePeriod.year} value={sourcePeriod.year}>
                {sourcePeriod.year}
              </option>
            ))}
          </select>
        </label>
        <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400">
          TW Sumber EPRIDE
          <select
            value={sourceTw ?? ''}
            onChange={(event) => onChangeTw(event.target.value ? Number(event.target.value) : null)}
            disabled={sourcePeriodsLoading || availableSourceTws.length === 0}
            className="input mt-1.5 normal-case disabled:opacity-50"
          >
            <option value="">Pilih TW</option>
            {availableSourceTws.map((tw) => (
              <option key={tw} value={tw}>TW{tw}</option>
            ))}
          </select>
        </label>
      </div>
      {preview && (
        <EprideSyncPreviewBox
          preview={preview}
          conflictResolutions={conflictResolutions}
          hideMatchedScores={hideMatchedScores}
          onAcceptAll={onAcceptAll}
          onIgnoreAll={onIgnoreAll}
          onToggleHideMatched={onToggleHideMatched}
          onResolveConflict={onResolveConflict}
        />
      )}
      <div className="mt-4 flex flex-wrap gap-2">
        <button
          type="button"
          onClick={onCheck}
          disabled={
            !analysisPeriod
            || sourceYear === null
            || sourceTw === null
            || action !== null
            || sourcePeriodsLoading
          }
          className="btn-secondary"
        >
          {action === 'checking'
            ? <Spinner size="sm" label="Memeriksa…" />
            : analysisPeriod && sourceYear !== null && sourceTw !== null
              ? `Periksa EPRIDE ${sourceYear} TW${sourceTw}`
              : 'Periksa EPRIDE'}
        </button>
        {previewMatchesSelection && (
          <button
            type="button"
            onClick={onSync}
            disabled={action !== null || unresolvedConflicts > 0}
            className="btn-primary"
          >
            {action === 'syncing'
              ? <Spinner size="sm" label="Menyinkronkan…" />
              : unresolvedConflicts > 0
                ? `Pilih ${unresolvedConflicts} konflik`
                : `Sinkronkan ${analysisPeriod}`}
          </button>
        )}
      </div>
    </div>
  );
}
