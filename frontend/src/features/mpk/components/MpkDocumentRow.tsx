import type { MpkDocumentRecord } from '../../../types';
import {
  clusterBadge,
  formatDate,
  formatRelativeAge,
  type SecureMutationKind,
} from '../utils/mpkHelpers';

interface MpkDocumentRowProps {
  record: MpkDocumentRecord;
  canManageDocuments: boolean;
  isSaving: boolean;
  onOpenDetail: (record: MpkDocumentRecord) => void;
  onOpenDocument: (record: MpkDocumentRecord) => void;
  onRequestMutation: (kind: SecureMutationKind, record: MpkDocumentRecord) => void;
}

export function MpkDocumentRow({
  record,
  canManageDocuments,
  isSaving,
  onOpenDetail,
  onOpenDocument,
  onRequestMutation,
}: MpkDocumentRowProps) {
  const relativeAge = formatRelativeAge(record.last_updated);
  const hasLongDescription = (record.description?.length ?? 0) > 110;

  return (
    <tr className="group transition-colors hover:bg-slate-800/40">
      <td className="whitespace-nowrap px-4 py-3.5 align-top">
        <div className="flex flex-col items-start gap-1">
          <span className="inline-flex rounded-md border border-sky-500/35 bg-sky-500/10 px-2 py-0.5 font-mono text-xs font-semibold text-sky-300">
            {record.version_label}
          </span>
          {record.base_document_id === null && (
            <span className="text-[10px] font-medium uppercase tracking-wider text-slate-500">
              Base
            </span>
          )}
        </div>
      </td>

      <td className="max-w-md px-4 py-3.5 align-top">
        <div className="flex items-start gap-1.5">
          <button
            type="button"
            onClick={() => onOpenDetail(record)}
            className="break-words text-left text-sm font-semibold leading-snug text-slate-100 transition hover:text-sky-300 focus-visible:outline-none focus-visible:underline"
          >
            {record.name}
          </button>
        </div>
        <p className="mt-1 line-clamp-2 break-words text-xs leading-relaxed text-slate-400">
          {record.description || 'Tidak ada deskripsi tambahan.'}
        </p>
        {hasLongDescription && (
          <button
            type="button"
            onClick={() => onOpenDetail(record)}
            className="mt-1 inline-flex items-center gap-1 text-[11px] font-medium text-sky-300/90 hover:text-sky-200"
          >
            Selengkapnya →
          </button>
        )}
      </td>

      <td className="whitespace-nowrap px-4 py-3.5 align-top">
        <span className={`inline-flex rounded-full border px-2.5 py-1 font-medium ${clusterBadge(record.cluster_display)}`}>
          {record.cluster_display}
        </span>
      </td>

      <td className="whitespace-nowrap px-4 py-3.5 align-top">
        <button
          type="button"
          onClick={() => onOpenDocument(record)}
          className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 font-semibold transition focus-visible:outline-none focus-visible:ring-2 ${
            record.high_security_encryption
              ? 'border-amber-500/35 bg-amber-500/10 text-amber-300 hover:bg-amber-500/20 focus-visible:ring-amber-400'
              : 'border-sky-500/30 bg-sky-500/10 text-sky-300 hover:bg-sky-500/20 focus-visible:ring-sky-400'
          }`}
        >
          {record.high_security_encryption ? (
            <svg aria-hidden="true" className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.9}>
              <rect x="4" y="11" width="16" height="9" rx="2" />
              <path strokeLinecap="round" d="M8 11V7a4 4 0 0 1 8 0v4" />
            </svg>
          ) : (
            <svg aria-hidden="true" className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.9}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M14 5h5v5M10 14L19 5M19 13v6H5V5h6" />
            </svg>
          )}
          <span>Buka</span>
        </button>
      </td>

      <td className="whitespace-nowrap px-4 py-3.5 align-top">
        {record.high_security_encryption ? (
          <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-500/35 bg-amber-500/10 px-2.5 py-1 font-medium text-amber-300">
            <svg aria-hidden="true" className="h-3 w-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 3l7 3v5c0 4.5-3 7.7-7 9-4-1.3-7-4.5-7-9V6l7-3z" />
            </svg>
            Enkripsi Tinggi
          </span>
        ) : record.has_document_password ? (
          <span className="inline-flex items-center gap-1.5 rounded-full border border-indigo-500/35 bg-indigo-500/10 px-2.5 py-1 font-medium text-indigo-300">
            <svg aria-hidden="true" className="h-3 w-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <circle cx="8" cy="15" r="3" />
              <path strokeLinecap="round" d="M10.5 12.5L19 4m-3 3l2 2" />
            </svg>
            Password
          </span>
        ) : (
          <span className="inline-flex rounded-full border border-slate-700/80 bg-slate-800/60 px-2.5 py-1 font-medium text-slate-400">
            Tanpa password
          </span>
        )}
      </td>

      <td className="whitespace-nowrap px-4 py-3.5 align-top text-slate-300">
        <div className="flex items-center gap-2">
          <div>
            <div className="font-medium">{formatDate(record.last_updated)}</div>
            {relativeAge && (
              <div className="text-[11px] text-slate-400">{relativeAge}</div>
            )}
          </div>
          {canManageDocuments && record.status === 'Active' && (
            <button
              type="button"
              title="Perbarui Last Updates menjadi hari ini"
              aria-label={`Perbarui Last Updates ${record.name} ${record.version_label}`}
              onClick={() => onRequestMutation('refresh', record)}
              disabled={isSaving}
              className="inline-flex size-7 items-center justify-center rounded-lg border border-sky-500/25 bg-sky-500/10 text-sky-300 transition hover:bg-sky-500/20 focus:outline-none focus:ring-2 focus:ring-sky-400 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <svg className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" d="M20 11a8 8 0 10-2.34 5.66M20 4v7h-7" />
              </svg>
            </button>
          )}
        </div>
      </td>

      <td className="whitespace-nowrap px-4 py-3.5 align-top">
        <span className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 font-medium ${
          record.status === 'Active'
            ? 'border-emerald-500/35 bg-emerald-500/10 text-emerald-300'
            : 'border-slate-600/70 bg-slate-800/60 text-slate-300'
        }`}>
          <span className={`h-1.5 w-1.5 rounded-full ${record.status === 'Active' ? 'bg-emerald-400' : 'bg-slate-400'}`} />
          {record.status === 'Active' ? 'Aktif' : 'Arsip'}
        </span>
      </td>

      {canManageDocuments && (
        <td className="whitespace-nowrap px-4 py-3.5 text-right align-top">
          <div className="inline-flex items-center gap-1 rounded-xl border border-slate-800/90 bg-slate-950/50 p-0.5">
            {record.status === 'Active' && (
              <button
                type="button"
                title="Edit versi"
                aria-label={`Edit ${record.name} ${record.version_label}`}
                onClick={() => onRequestMutation('edit', record)}
                className="rounded-lg p-1.5 text-sky-300 transition hover:bg-sky-500/15 focus:outline-none focus:ring-2 focus:ring-sky-400"
              >
                <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" d="M16.862 4.487l2.651 2.651M4 20l4.5-1 11-11a1.875 1.875 0 00-2.65-2.65l-11 11L4 20z" />
                </svg>
              </button>
            )}
            {record.status === 'Active' && record.base_document_id === null && (
              <button
                type="button"
                title="Arsipkan seluruh dokumen"
                aria-label={`Arsipkan ${record.name}`}
                onClick={() => onRequestMutation('archive', record)}
                className="rounded-lg p-1.5 text-amber-300 transition hover:bg-amber-500/15 focus:outline-none focus:ring-2 focus:ring-amber-400"
              >
                <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" d="M3 7h18M5 7v13h14V7M9 11h6M4 3h16v4H4z" />
                </svg>
              </button>
            )}
            {record.status === 'Archived' && record.base_document_id === null && (
              <>
                <button
                  type="button"
                  title="Pulihkan seluruh dokumen"
                  aria-label={`Pulihkan ${record.name}`}
                  onClick={() => onRequestMutation('restore', record)}
                  className="rounded-lg p-1.5 text-emerald-300 transition hover:bg-emerald-500/15 focus:outline-none focus:ring-2 focus:ring-emerald-400"
                >
                  <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" d="M4 4v6h6M5.5 15a7 7 0 109.5-9l-5 4" />
                  </svg>
                </button>
                <button
                  type="button"
                  title="Hapus dokumen permanen"
                  aria-label={`Hapus permanen ${record.name}`}
                  onClick={() => onRequestMutation('permanent', record)}
                  className="rounded-lg p-1.5 text-rose-300 transition hover:bg-rose-500/15 focus:outline-none focus:ring-2 focus:ring-rose-400"
                >
                  <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" d="M4 7h16M10 11v6m4-6v6M5 7l1 13h12l1-13M9 7V4h6v3" />
                  </svg>
                </button>
              </>
            )}
            <button
              type="button"
              title="Hapus versi"
              aria-label={`Hapus ${record.name} ${record.version_label}`}
              onClick={() => onRequestMutation('delete-version', record)}
              className="rounded-lg p-1.5 text-rose-300 transition hover:bg-rose-500/15 focus:outline-none focus:ring-2 focus:ring-rose-400"
            >
              <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" d="M4 7h16M10 11v6m4-6v6M5 7l1 13h12l1-13M9 7V4h6v3" />
              </svg>
            </button>
          </div>
        </td>
      )}
    </tr>
  );
}
