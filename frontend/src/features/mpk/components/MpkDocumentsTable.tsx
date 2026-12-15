import type { MpkDocumentRecord } from '../../../types';
import { Spinner } from '../../../components/Spinner';
import {
  clusterBadge,
  formatDate,
  formatRelativeAge,
  type SecureMutationKind,
} from '../utils/mpkHelpers';
import { MobileMpkCardList } from './MobileMpkCardList';
import { MpkDocumentRow } from './MpkDocumentRow';

interface MpkDocumentsTableProps {
  records: MpkDocumentRecord[];
  total: number;
  page: number;
  pageSize: number;
  pageCount: number;
  isLoading: boolean;
  isSaving: boolean;
  isMobile: boolean;
  canManageDocuments: boolean;
  hasActiveFilters: boolean;
  onResetFilters: () => void;
  onAddDocument: () => void;
  onOpenDetail: (record: MpkDocumentRecord) => void;
  onOpenDocument: (record: MpkDocumentRecord) => void;
  onRequestMutation: (kind: SecureMutationKind, record: MpkDocumentRecord) => void;
  onPrevPage: () => void;
  onNextPage: () => void;
}

export function MpkDocumentsTable({
  records,
  total,
  page,
  pageSize,
  pageCount,
  isLoading,
  isSaving,
  isMobile,
  canManageDocuments,
  hasActiveFilters,
  onResetFilters,
  onAddDocument,
  onOpenDetail,
  onOpenDocument,
  onRequestMutation,
  onPrevPage,
  onNextPage,
}: MpkDocumentsTableProps) {
  if (isLoading) {
    return <div className="flex justify-center p-14"><Spinner label="Memuat dokumen…" /></div>;
  }

  if (records.length === 0) {
    return (
      <div className="p-14 text-center">
        <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl border border-slate-800 bg-slate-900 text-slate-400">
          <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.6} aria-hidden="true">
            <path strokeLinecap="round" strokeLinejoin="round" d="M3 7a2 2 0 012-2h4l2 2h8a2 2 0 012 2v8a2 2 0 01-2 2H5a2 2 0 01-2-2V7z" />
          </svg>
        </div>
        <p className="text-sm font-semibold text-slate-200">Belum ada dokumen yang cocok</p>
        <p className="mt-1 text-xs text-slate-400">
          {hasActiveFilters
            ? 'Coba ubah kata kunci pencarian, cluster, atau tab status.'
            : 'Tambahkan dokumen pendukung rapat MPK pertama Anda.'}
        </p>
        <div className="mt-4 flex flex-wrap justify-center gap-2">
          {hasActiveFilters && (
            <button type="button" onClick={onResetFilters} className="btn-secondary">
              Reset Filter
            </button>
          )}
          {canManageDocuments && (
            <button type="button" onClick={onAddDocument} className="btn-primary">
              Tambah Dokumen
            </button>
          )}
        </div>
      </div>
    );
  }

  const tableEl = (
    <div className="max-h-[68vh] overflow-auto">
      <table className="w-full table-auto text-left text-xs">
        <thead className="mpk-table-head sticky top-0 z-10 border-b border-slate-800 bg-slate-900/95 text-[11px] uppercase tracking-wider text-slate-300 backdrop-blur-md">
          <tr>
            <th className="px-4 py-3.5 font-semibold">Versi</th>
            <th className="px-4 py-3.5 font-semibold">Dokumen &amp; Deskripsi</th>
            <th className="px-4 py-3.5 font-semibold">Cluster</th>
            <th className="px-4 py-3.5 font-semibold">Tautan</th>
            <th className="px-4 py-3.5 font-semibold">Keamanan</th>
            <th className="px-4 py-3.5 font-semibold">Last Updates</th>
            <th className="px-4 py-3.5 font-semibold">Status</th>
            {canManageDocuments && (
              <th className="px-4 py-3.5 text-right font-semibold">Aksi</th>
            )}
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-800/80">
          {records.map((record) => (
            <MpkDocumentRow
              key={record.id}
              record={record}
              canManageDocuments={canManageDocuments}
              isSaving={isSaving}
              onOpenDetail={onOpenDetail}
              onOpenDocument={onOpenDocument}
              onRequestMutation={onRequestMutation}
            />
          ))}
        </tbody>
      </table>
    </div>
  );

  return (
    <>
      {isMobile ? (
        <MobileMpkCardList
          records={records}
          canManageDocuments={canManageDocuments}
          isSaving={isSaving}
          formatDate={formatDate}
          formatRelativeAge={formatRelativeAge}
          getClusterBadge={clusterBadge}
          onOpenDetail={onOpenDetail}
          onOpenDocument={onOpenDocument}
          onAction={onRequestMutation}
          tableContent={tableEl}
        />
      ) : (
        tableEl
      )}

      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-800 px-5 py-4 text-xs text-slate-400">
        <span>
          Menampilkan {total === 0 ? 0 : (page - 1) * pageSize + 1}–{Math.min(page * pageSize, total)} dari {total} versi
        </span>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onPrevPage}
            disabled={page <= 1}
            className="btn-secondary py-1.5 text-xs disabled:cursor-not-allowed disabled:opacity-50"
          >
            Sebelumnya
          </button>
          <span className="px-2 font-medium text-slate-300">
            Halaman {page} / {pageCount}
          </span>
          <button
            type="button"
            onClick={onNextPage}
            disabled={page >= pageCount}
            className="btn-secondary py-1.5 text-xs disabled:cursor-not-allowed disabled:opacity-50"
          >
            Berikutnya
          </button>
        </div>
      </div>
    </>
  );
}
