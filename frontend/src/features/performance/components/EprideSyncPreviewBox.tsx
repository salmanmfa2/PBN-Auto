import type { PerformanceCorrectionSyncPreview } from '../api/performanceTypes';
import { numberFormatter } from '../utils/performanceFormatters';

interface EprideSyncPreviewBoxProps {
  preview: PerformanceCorrectionSyncPreview;
  conflictResolutions: Record<string, string>;
  hideMatchedScores: boolean;
  onAcceptAll: () => void;
  onIgnoreAll: () => void;
  onToggleHideMatched: () => void;
  onResolveConflict: (nip: string, value: string) => void;
}

export function EprideSyncPreviewBox({
  preview,
  conflictResolutions,
  hideMatchedScores,
  onAcceptAll,
  onIgnoreAll,
  onToggleHideMatched,
  onResolveConflict,
}: EprideSyncPreviewBoxProps) {
  return (
    <div role="status" className="mt-4 space-y-1.5 rounded-xl border border-slate-700 bg-slate-900/60 p-3.5 text-xs text-slate-300">
      <p className="font-semibold text-emerald-300">
        Sumber EPRIDE {preview.source_year} TW{preview.source_tw} untuk dataset {preview.period}: {numberFormatter.format(preview.source_row_count)} baris eligible, {numberFormatter.format(preview.source_nip_count)} NIP unik.
      </p>
      <p>
        Pemeriksaan: {numberFormatter.format(preview.row_count)} pegawai; cocok {numberFormatter.format(preview.matched_count)}; tidak cocok atau bernilai 0 akan dipertahankan: {numberFormatter.format(preview.unmatched_count)}.
      </p>
      {preview.duplicate_nip_group_count > 0 && (
        <p>{numberFormatter.format(preview.duplicate_nip_group_count)} kelompok NIP duplikat akan diproses sesuai aturan koreksi.</p>
      )}
      {preview.ignored_unit_row_count > 0 && (
        <p>{numberFormatter.format(preview.ignored_unit_row_count)} baris dengan idUnit bukan 13 digit akan diabaikan.</p>
      )}
      {preview.source_only_nip_count > 0 && (
        <p>{numberFormatter.format(preview.source_only_nip_count)} NIP sumber tidak ada dalam dataset.</p>
      )}
      {preview.changed_rows.length > 0 && (
        <div className="mt-3 overflow-x-auto rounded-xl border border-slate-700">
          <table className="w-full min-w-[620px] text-left text-xs">
            <thead className="bg-slate-800/80 text-[11px] uppercase tracking-wider text-slate-300">
              <tr>
                <th className="px-3 py-2">NIP</th>
                <th className="px-3 py-2">Pegawai</th>
                <th className="px-3 py-2">Data lama</th>
                <th className="px-3 py-2">Pride</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800">
              {preview.changed_rows
                .filter((row) => (
                  !hideMatchedScores
                  || row.is_conflict
                  || row.existing_value !== row.pride_value
                ))
                .map((row) => (
                  <tr key={row.nip}>
                    <td className="px-3 py-2 font-mono">{row.nip}</td>
                    <td className="px-3 py-2">{row.employee_name || '—'}</td>
                    <td className="px-3 py-2 font-mono">
                      {row.existing_value === null ? '—' : numberFormatter.format(row.existing_value)}
                    </td>
                    <td className="px-3 py-2 font-mono text-sky-300">
                      {row.is_conflict
                        ? 'Konflik · lihat pilihan di bawah'
                        : row.pride_value === null
                          ? '—'
                          : numberFormatter.format(row.pride_value)}
                    </td>
                  </tr>
                ))}
            </tbody>
          </table>
        </div>
      )}
      <div className="mt-3 flex flex-wrap gap-2">
        <button
          type="button"
          onClick={onAcceptAll}
          disabled={preview.conflicts.length === 0}
          className="btn-primary px-3 py-1.5 text-xs"
        >
          Accept All Pride
        </button>
        <button
          type="button"
          onClick={onIgnoreAll}
          disabled={preview.conflicts.length === 0}
          className="btn-secondary px-3 py-1.5 text-xs"
        >
          Ignore All Pride
        </button>
        <button
          type="button"
          onClick={onToggleHideMatched}
          aria-pressed={hideMatchedScores}
          className="ml-auto inline-flex items-center rounded-lg border border-slate-700 bg-slate-950/50 px-3 py-1.5 text-xs text-slate-300"
        >
          {hideMatchedScores ? 'Tampilkan yang cocok' : 'Sembunyikan yang cocok'}
        </button>
      </div>
      {preview.conflicts.length > 0 && (
        <div className="mt-3 space-y-3 rounded-xl border border-amber-500/40 bg-amber-500/10 p-3">
          <p className="font-semibold text-amber-200">
            Pilih satu nilai koreksi untuk setiap NIP yang memiliki konflik:
          </p>
          {preview.conflicts.map((conflict) => (
            <fieldset key={conflict.nip} className="space-y-2">
              <legend className="font-mono font-semibold text-slate-100">
                NIP {conflict.nip}
                {conflict.employee_name ? ` · ${conflict.employee_name}` : ''}
                {conflict.existing_value !== null && conflict.existing_value !== undefined
                  ? ` · Lama ${numberFormatter.format(conflict.existing_value)}`
                  : ''}
              </legend>
              {conflict.candidates
                .filter((candidate) => (
                  !hideMatchedScores
                  || Number(candidate.value) !== conflict.existing_value
                ))
                .map((candidate) => (
                  <label
                    key={`${conflict.nip}-${candidate.value}`}
                    className="flex cursor-pointer gap-2 rounded-lg border border-slate-700 bg-slate-950/40 p-2"
                  >
                    <input
                      type="radio"
                      name={`epride-conflict-${conflict.nip}`}
                      value={candidate.value}
                      checked={conflictResolutions[conflict.nip] === candidate.value}
                      onChange={() => onResolveConflict(conflict.nip, candidate.value)}
                      aria-label={`Pilih koreksi ${candidate.value} untuk NIP ${conflict.nip}`}
                      className="mt-1 accent-sky-400"
                    />
                    <span className="min-w-0">
                      <span className="block font-medium text-slate-100">
                        Nilai koreksi {candidate.value}
                      </span>
                      {candidate.sources.map((source, sourceIndex) => (
                        <span
                          key={`${source.form_id}-${source.id_unit}-${sourceIndex}`}
                          className="block break-words text-[11px] text-slate-400"
                        >
                          Form {source.form_id || '—'} · idUnit {source.id_unit}
                          {source.submitted_at ? ` · ${source.submitted_at}` : ''}
                        </span>
                      ))}
                    </span>
                  </label>
                ))}
            </fieldset>
          ))}
        </div>
      )}
    </div>
  );
}
