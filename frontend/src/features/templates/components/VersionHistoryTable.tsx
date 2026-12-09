import { Spinner } from '../../../components/Spinner';
import type {
  TemplateSlotDetailResponse,
  TemplateSlotSummary,
  TemplateVersionDetail,
  TemplateVersionActionResponse,
} from '../types';

interface VersionHistoryTableProps {
  slot: TemplateSlotSummary | null;
  detail: TemplateSlotDetailResponse | null;
  canEdit: boolean;
  isLoading: boolean;
  isActivating: boolean;
  isResetting: boolean;
  isDeleting: boolean;
  actionError: string | null;
  activateTemplate: (
    slotKey: TemplateSlotSummary['slot_key'],
    versionId: number,
    confirmWarnings?: boolean,
  ) => Promise<TemplateVersionActionResponse | null>;
  deleteTemplate: (
    slotKey: TemplateSlotSummary['slot_key'],
    versionId: number,
  ) => Promise<{ deleted: boolean; version_id: number } | null>;
  resetToDefault: (
    slotKey: TemplateSlotSummary['slot_key'],
    reason?: string,
  ) => Promise<TemplateSlotDetailResponse | null>;
  downloadVersion: (
    slotKey: TemplateSlotSummary['slot_key'],
    versionId: number,
  ) => Promise<Blob | null>;
  onPreviewVersion: (versionId: number) => void;
}

function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.append(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 0);
}

export function VersionHistoryTable({
  slot,
  detail,
  canEdit,
  isLoading,
  isActivating,
  isResetting,
  isDeleting,
  actionError,
  activateTemplate,
  deleteTemplate,
  resetToDefault,
  downloadVersion,
  onPreviewVersion,
}: VersionHistoryTableProps) {
  const handleActivate = (version: TemplateVersionDetail) => {
    if (!slot) return;
    if (
      version.validation_status === 'warning'
      && !window.confirm(`Versi v${version.version_number} memiliki peringatan. Tetap aktivasi?`)
    ) return;
    void activateTemplate(slot.slot_key, version.id, version.validation_status === 'warning');
  };

  const handleDelete = (version: TemplateVersionDetail) => {
    if (!slot) return;
    if (!window.confirm(`Hapus versi v${version.version_number}? Tindakan ini tidak dapat dibatalkan.`)) return;
    void deleteTemplate(slot.slot_key, version.id);
  };

  const handleReset = () => {
    if (!slot) return;
    if (!window.confirm('Kembalikan slot ini ke template bawaan? Versi kustom akan dipertahankan untuk rollback.')) return;
    void resetToDefault(slot.slot_key);
  };

  const handleDownload = async (version: TemplateVersionDetail) => {
    if (!slot) return;
    const blob = await downloadVersion(slot.slot_key, version.id);
    if (blob) downloadBlob(blob, version.original_filename);
  };

  return (
    <section className="rounded-2xl border border-slate-800 bg-slate-900/75 shadow-lg">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 px-5 py-4">
        <div>
          <h3 className="text-sm font-semibold text-slate-100">Riwayat Versi</h3>
          <p className="mt-1 text-xs text-slate-400">
            {detail ? `${detail.versions.length} versi tersimpan` : 'Belum ada riwayat'}
          </p>
        </div>
        {slot?.active_source === 'custom' && canEdit && (
          <button
            type="button"
            disabled={isResetting}
            onClick={handleReset}
            className="btn-secondary !rounded-xl !px-3 !py-2 text-xs font-semibold disabled:opacity-50"
          >
            {isResetting ? 'Mereset…' : 'Reset ke Default'}
          </button>
        )}
      </div>

      {actionError && (
        <div className="px-5 pt-3">
          <p className="rounded-xl border border-rose-700/50 bg-rose-900/20 px-3 py-2 text-xs text-rose-200" role="alert">
            {actionError}
          </p>
        </div>
      )}

      {isLoading ? (
        <div className="flex justify-center py-10">
          <Spinner size="sm" label="Memuat riwayat versi…" />
        </div>
      ) : (
        <div className="max-h-[48vh] overflow-auto">
          <table className="w-full min-w-[760px] border-collapse text-left text-xs">
            <thead className="sticky top-0 z-10 bg-slate-950 text-[11px] uppercase tracking-wider text-slate-400">
              <tr>
                <th className="border-b border-slate-800 px-4 py-3 font-semibold">Versi</th>
                <th className="border-b border-slate-800 px-4 py-3 font-semibold">File</th>
                <th className="border-b border-slate-800 px-4 py-3 font-semibold">Status</th>
                <th className="border-b border-slate-800 px-4 py-3 font-semibold">Unggah</th>
                <th className="border-b border-slate-800 px-4 py-3 text-right font-semibold">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/70">
              {(detail?.versions ?? []).map((version) => (
                <tr key={version.id} className="transition-colors hover:bg-slate-800/40">
                  <td className="px-4 py-3">
                    <span className="font-mono font-semibold text-slate-200">v{version.version_number}</span>
                    {version.is_active && (
                      <span className="ml-2 rounded-full border border-emerald-500/40 bg-emerald-500/15 px-2 py-0.5 text-[10px] font-semibold text-emerald-300">
                        Aktif
                      </span>
                    )}
                  </td>
                  <td className="px-4 py-3">
                    <p className="max-w-52 truncate font-medium text-slate-200" title={version.original_filename}>
                      {version.original_filename}
                    </p>
                    <p className="mt-0.5 text-[11px] text-slate-500">{(version.file_size_bytes / 1024).toFixed(1)} KB</p>
                  </td>
                  <td className="px-4 py-3">
                    <span className={`rounded-full px-2 py-1 text-[10px] font-semibold ${
                      version.validation_status === 'valid'
                        ? 'border border-emerald-500/40 bg-emerald-500/15 text-emerald-300'
                        : version.validation_status === 'warning'
                          ? 'border border-amber-500/40 bg-amber-500/15 text-amber-300'
                          : 'border border-rose-700/50 bg-rose-900/30 text-rose-200'
                    }`}>
                      {version.validation_status === 'valid' ? 'Valid' : version.validation_status === 'warning' ? 'Peringatan' : 'Tidak Valid'}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-slate-400">
                    {version.uploaded_by ?? '—'}
                  </td>
                  <td className="px-4 py-2 text-right">
                    <div className="flex justify-end gap-1.5">
                      <button type="button" onClick={() => onPreviewVersion(version.id)} className="rounded-lg border border-slate-700 px-2 py-1 text-[11px] text-slate-300 hover:border-sky-500/40 hover:text-sky-200">
                        Pratinjau
                      </button>
                      <button type="button" onClick={() => void handleDownload(version)} className="rounded-lg border border-slate-700 px-2 py-1 text-[11px] text-slate-300 hover:border-sky-500/40 hover:text-sky-200">
                        Unduh
                      </button>
                      {!version.is_active && canEdit && (
                        <button
                          type="button"
                          disabled={isActivating || version.validation_status === 'invalid'}
                          onClick={() => handleActivate(version)}
                          className="rounded-lg border border-emerald-500/40 bg-emerald-500/10 px-2 py-1 text-[11px] font-semibold text-emerald-300 disabled:opacity-50"
                        >
                          {slot?.active_source === 'custom' ? 'Rollback' : 'Aktifkan'}
                        </button>
                      )}
                      {!version.is_active && canEdit && (
                        <button type="button" disabled={isDeleting} onClick={() => handleDelete(version)} className="rounded-lg border border-rose-700/50 px-2 py-1 text-[11px] text-rose-200 hover:bg-rose-900/20 disabled:opacity-50">
                          Hapus
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
              {(detail?.versions.length ?? 0) === 0 && (
                <tr>
                  <td colSpan={5} className="px-4 py-10 text-center text-slate-500">
                    Belum ada versi kustom untuk slot ini.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
