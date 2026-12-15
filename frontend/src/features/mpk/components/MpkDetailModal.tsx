import type { MpkDocumentRecord } from '../../../types';
import { clusterBadge, formatDate } from '../utils/mpkHelpers';

interface MpkDetailModalProps {
  record: MpkDocumentRecord | null;
  onClose: () => void;
  onOpenDocument: (record: MpkDocumentRecord) => void;
}

export function MpkDetailModal({
  record,
  onClose,
  onOpenDocument,
}: MpkDetailModalProps) {
  if (!record) return null;

  return (
    <div
      className="fixed inset-0 z-[70] flex items-center justify-center overflow-y-auto bg-slate-950/75 p-4 backdrop-blur-xs"
      role="presentation"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <section
        className="mpk-modal max-h-[92dvh] w-full max-w-xl overflow-y-auto rounded-3xl border border-slate-700/80 bg-slate-900 p-5 shadow-2xl ring-1 ring-inset ring-white/10 sm:p-6"
        role="dialog"
        aria-modal="true"
        aria-labelledby="mpk-detail-title"
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex rounded-md border border-sky-500/35 bg-sky-500/10 px-2.5 py-0.5 font-mono text-xs font-semibold text-sky-300">
              {record.version_label}
            </span>
            <span className={`inline-flex rounded-full border px-2.5 py-0.5 text-xs font-medium ${clusterBadge(record.cluster_display)}`}>
              {record.cluster_display}
            </span>
            <span className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium ${
              record.status === 'Active'
                ? 'border-emerald-500/35 bg-emerald-500/10 text-emerald-300'
                : 'border-slate-600/70 bg-slate-800/60 text-slate-300'
            }`}>
              {record.status === 'Active' ? 'Aktif' : 'Arsip'}
            </span>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup detail dokumen"
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-slate-200"
          >
            ×
          </button>
        </div>

        <h2 id="mpk-detail-title" className="mt-3 text-lg font-bold leading-snug text-slate-100">
          {record.name}
        </h2>

        <div className="mpk-subpanel mt-4 max-h-60 overflow-y-auto rounded-2xl border border-slate-800 bg-slate-950/60 p-4 text-sm leading-relaxed text-slate-300">
          <p className="whitespace-pre-line break-words">
            {record.description || 'Tidak ada deskripsi tambahan untuk dokumen ini.'}
          </p>
        </div>

        <div className="mt-4 grid grid-cols-2 gap-3 text-xs">
          <div className="mpk-subpanel rounded-xl border border-slate-800 bg-slate-950/50 p-3">
            <span className="block text-slate-400">Last Updates</span>
            <span className="mt-0.5 block font-semibold text-slate-200">
              {formatDate(record.last_updated)}
            </span>
          </div>
          <div className="mpk-subpanel rounded-xl border border-slate-800 bg-slate-950/50 p-3">
            <span className="block text-slate-400">Perlindungan Tautan</span>
            <span className="mt-0.5 block font-semibold text-slate-200">
              {record.high_security_encryption
                ? 'Enkripsi Tinggi (Password)'
                : record.has_document_password
                  ? 'Password Dokumen'
                  : 'Tanpa Password'}
            </span>
          </div>
        </div>

        <div className="mt-6 flex flex-wrap items-center justify-end gap-2.5 border-t border-slate-800 pt-4">
          <button type="button" onClick={onClose} className="btn-secondary">
            Tutup
          </button>
          <button
            type="button"
            onClick={() => {
              onClose();
              onOpenDocument(record);
            }}
            className="btn-primary"
          >
            Buka Dokumen
          </button>
        </div>
      </section>
    </div>
  );
}
