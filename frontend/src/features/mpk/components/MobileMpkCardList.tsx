import { useState, type ReactNode } from 'react';
import { BottomSheet } from '../../../components/mobile/BottomSheet';
import { ResponsiveDataView } from '../../../components/mobile/ResponsiveDataView';
import type { MpkDocumentRecord } from '../../../types';

type MpkCardActionKind =
  | 'edit'
  | 'delete-version'
  | 'archive'
  | 'restore'
  | 'permanent'
  | 'refresh';

interface MobileMpkCardListProps {
  records: MpkDocumentRecord[];
  canManageDocuments: boolean;
  isSaving: boolean;
  formatDate: (value: string) => string;
  formatRelativeAge: (value: string) => string | null;
  getClusterBadge: (clusterDisplay: string) => string;
  onOpenDetail: (record: MpkDocumentRecord) => void;
  onOpenDocument: (record: MpkDocumentRecord) => void;
  onAction: (kind: MpkCardActionKind, record: MpkDocumentRecord) => void;
  tableContent: ReactNode;
}

export function MobileMpkCardList({
  records,
  canManageDocuments,
  isSaving,
  formatDate,
  formatRelativeAge,
  getClusterBadge,
  onOpenDetail,
  onOpenDocument,
  onAction,
  tableContent,
}: MobileMpkCardListProps) {
  const [viewMode, setViewMode] = useState<'cards' | 'table'>('cards');
  const [actionRecord, setActionRecord] = useState<MpkDocumentRecord | null>(null);

  const triggerAction = (kind: MpkCardActionKind) => {
    if (!actionRecord) return;
    const target = actionRecord;
    setActionRecord(null);
    onAction(kind, target);
  };

  return (
    <div className="p-3 sm:p-4">
      <ResponsiveDataView
        mode={viewMode}
        onChangeMode={setViewMode}
        countLabel={`${records.length} dokumen`}
        cardContent={
          <div className="space-y-2.5">
            {records.map((record) => {
              const relativeAge = formatRelativeAge(record.last_updated);
              const isLocked = record.high_security_encryption || record.has_document_password;
              return (
                <article
                  key={record.id}
                  className="mobile-card space-y-2.5 rounded-2xl border border-slate-800 bg-slate-950/65 p-3.5 text-xs"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="rounded-md border border-sky-500/35 bg-sky-500/10 px-2 py-0.5 font-mono text-[11px] font-semibold text-sky-300">
                        {record.version_label}
                      </span>
                      <span className={`rounded-full border px-2 py-0.5 text-[10px] font-medium ${getClusterBadge(record.cluster_display)}`}>
                        {record.cluster_display}
                      </span>
                      {isLocked && (
                        <span className="rounded-full border border-amber-500/35 bg-amber-500/10 px-2 py-0.5 text-[10px] font-medium text-amber-200">
                          🔒 Terkunci
                        </span>
                      )}
                    </div>
                    <span
                      className={`shrink-0 rounded-full border px-2 py-0.5 text-[10px] font-medium ${
                        record.status === 'Active'
                          ? 'border-emerald-500/35 bg-emerald-500/10 text-emerald-300'
                          : 'border-slate-600/70 bg-slate-800/60 text-slate-300'
                      }`}
                    >
                      {record.status === 'Active' ? 'Aktif' : 'Arsip'}
                    </span>
                  </div>

                  <button
                    type="button"
                    onClick={() => onOpenDetail(record)}
                    className="block w-full text-left"
                  >
                    <p className="text-sm font-bold leading-snug text-slate-100">{record.name}</p>
                    {record.description && (
                      <p className="mt-1 line-clamp-2 text-[11px] leading-relaxed text-slate-400">
                        {record.description}
                      </p>
                    )}
                  </button>

                  <div className="flex items-center justify-between gap-2 border-t border-slate-800/70 pt-2">
                    <div className="text-[11px] text-slate-400">
                      <span>{formatDate(record.last_updated)}</span>
                      {relativeAge && <span className="ml-1.5 text-sky-300">· {relativeAge}</span>}
                    </div>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        disabled={isSaving}
                        onClick={() => onOpenDocument(record)}
                        className="btn-primary min-h-[38px] rounded-xl px-3.5 text-[11px] font-semibold"
                      >
                        {isLocked ? 'Buka 🔒' : 'Buka ↗'}
                      </button>
                      {canManageDocuments && (
                        <button
                          type="button"
                          disabled={isSaving}
                          onClick={() => setActionRecord(record)}
                          aria-label={`Aksi lainnya untuk ${record.name}`}
                          className="min-h-[38px] min-w-[38px] rounded-xl border border-slate-700 bg-slate-900 px-2.5 text-sm font-bold text-slate-200 hover:bg-slate-800"
                        >
                          ⋯
                        </button>
                      )}
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        }
        tableContent={tableContent}
      />

      <BottomSheet
        isOpen={Boolean(actionRecord)}
        onClose={() => setActionRecord(null)}
        title={actionRecord ? `${actionRecord.name} (${actionRecord.version_label})` : 'Aksi Dokumen'}
      >
        {actionRecord && (
          <div className="space-y-2 text-xs">
            <button
              type="button"
              onClick={() => {
                const target = actionRecord;
                setActionRecord(null);
                onOpenDetail(target);
              }}
              className="flex min-h-[44px] w-full items-center justify-between rounded-xl border border-slate-800 bg-slate-950/60 px-3.5 font-semibold text-slate-200"
            >
              <span>Lihat Detail Lengkap</span>
              <span className="text-slate-400">›</span>
            </button>
            <button
              type="button"
              onClick={() => triggerAction('refresh')}
              className="flex min-h-[44px] w-full items-center justify-between rounded-xl border border-sky-500/35 bg-sky-500/10 px-3.5 font-semibold text-sky-200"
            >
              <span>Perbarui Last Updates ke Hari Ini</span>
            </button>
            <button
              type="button"
              onClick={() => triggerAction('edit')}
              className="flex min-h-[44px] w-full items-center justify-between rounded-xl border border-slate-700 bg-slate-900 px-3.5 font-semibold text-slate-100"
            >
              <span>Edit Metadata &amp; Tautan</span>
            </button>
            {actionRecord.status === 'Active' ? (
              <button
                type="button"
                onClick={() => triggerAction('archive')}
                className="flex min-h-[44px] w-full items-center justify-between rounded-xl border border-amber-500/35 bg-amber-500/10 px-3.5 font-semibold text-amber-200"
              >
                <span>Arsipkan Seluruh Versi Dokumen</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => triggerAction('restore')}
                className="flex min-h-[44px] w-full items-center justify-between rounded-xl border border-emerald-500/35 bg-emerald-500/10 px-3.5 font-semibold text-emerald-200"
              >
                <span>Pulihkan Dokumen</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => triggerAction('delete-version')}
              className="flex min-h-[44px] w-full items-center justify-between rounded-xl border border-rose-500/35 bg-rose-500/10 px-3.5 font-semibold text-rose-200"
            >
              <span>Hapus Versi {actionRecord.version_label}</span>
            </button>
            <button
              type="button"
              onClick={() => triggerAction('permanent')}
              className="flex min-h-[44px] w-full items-center justify-between rounded-xl border border-rose-600/50 bg-rose-950/50 px-3.5 font-semibold text-rose-300"
            >
              <span>Hapus Permanen Semua Versi</span>
            </button>
          </div>
        )}
      </BottomSheet>
    </div>
  );
}
