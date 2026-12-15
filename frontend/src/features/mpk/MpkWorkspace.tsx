import { useNavigate } from 'react-router-dom';
import { useMenuAccess } from '../../contexts/MenuAccessContext';
import { useViewport } from '../../hooks/useViewport';
import { MpkDetailModal } from './components/MpkDetailModal';
import { MpkDocumentsTable } from './components/MpkDocumentsTable';
import { MpkFormModal } from './components/MpkFormModal';
import { MpkHeader } from './components/MpkHeader';
import { MpkSecurityModals } from './components/MpkSecurityModals';
import { MpkToolbar } from './components/MpkToolbar';
import { useMpkDocuments } from './hooks/useMpkDocuments';
import { useMpkModals } from './hooks/useMpkModals';

export function MpkWorkspace() {
  const navigate = useNavigate();
  const { isMobile } = useViewport();
  const { canEdit } = useMenuAccess();
  const canManageDocuments = canEdit('progress-bahan');

  const docs = useMpkDocuments();
  const modals = useMpkModals({
    page: docs.page,
    setPage: docs.setPage,
    refreshRecords: docs.refreshRecords,
    searchInputRef: docs.searchInputRef,
  });

  return (
    <main className="mpk-doc-page relative isolate min-h-screen overflow-x-clip bg-surface-950 px-3 pb-16 pt-4 text-slate-100 md:px-6 md:pt-24 lg:px-8 lg:pt-28">
      <div
        className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(ellipse_80%_45%_at_50%_-10%,rgba(14,165,233,0.14),transparent)]"
        aria-hidden="true"
      />
      <div
        className="pointer-events-none absolute inset-0 -z-10 opacity-[0.03]"
        style={{
          backgroundImage: 'linear-gradient(to right, currentColor 1px, transparent 1px), linear-gradient(to bottom, currentColor 1px, transparent 1px)',
          backgroundSize: '36px 36px',
        }}
        aria-hidden="true"
      />

      <div className="mx-auto max-w-[1500px]">
        <MpkHeader
          total={docs.total}
          activeStatusLabel={docs.activeStatusLabel}
          canManageDocuments={canManageDocuments}
          onNavigateDashboard={() => navigate('/')}
          onAddDocument={modals.openNewChoice}
        />

        {docs.loadError && (
          <div role="alert" className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-rose-700/60 bg-rose-900/30 px-4 py-3 text-sm text-rose-200 backdrop-blur-md">
            <span>Gagal memuat dokumen: {docs.loadError}</span>
            <button type="button" onClick={() => void docs.refreshRecords(docs.page)} className="btn-secondary">
              Coba lagi
            </button>
          </div>
        )}

        {modals.actionError && (
          <div role="alert" className="mt-4 flex items-center justify-between gap-3 rounded-2xl border border-rose-700/60 bg-rose-900/30 px-4 py-3 text-sm text-rose-200 backdrop-blur-md">
            <span>{modals.actionError}</span>
            <button
              type="button"
              onClick={() => modals.setActionError(null)}
              aria-label="Tutup pesan galat"
              className="rounded-lg p-1 text-rose-300 hover:bg-rose-500/20"
            >
              ×
            </button>
          </div>
        )}

        {modals.notice && (
          <div role="status" className="mt-4 flex items-center justify-between gap-3 rounded-2xl border border-emerald-700/60 bg-emerald-900/25 px-4 py-3 text-sm text-emerald-200 backdrop-blur-md">
            <span>{modals.notice}</span>
            <button
              type="button"
              onClick={() => modals.setNotice(null)}
              aria-label="Tutup notifikasi"
              className="rounded-lg p-1 text-emerald-300 hover:bg-emerald-500/20"
            >
              ×
            </button>
          </div>
        )}

        <section className="mpk-card mt-5 overflow-hidden rounded-3xl border border-slate-800/90 bg-slate-900/75 shadow-xl ring-1 ring-inset ring-white/5 backdrop-blur-xl">
          <MpkToolbar
            statusFilter={docs.statusFilter}
            onStatusChange={docs.setStatusFilter}
            recordsCount={docs.records.length}
            total={docs.total}
            searchQuery={docs.searchQuery}
            onSearchChange={docs.setSearchQuery}
            searchInputRef={docs.searchInputRef}
            clusterFilter={docs.clusterFilter}
            onClusterChange={docs.setClusterFilter}
            clusterOptions={docs.clusterOptions}
            quickClusterPills={docs.quickClusterPills}
            hasActiveFilters={docs.hasActiveFilters}
            onResetFilters={docs.resetAllFilters}
          />

          <MpkDocumentsTable
            records={docs.records}
            total={docs.total}
            page={docs.page}
            pageSize={docs.pageSize}
            pageCount={docs.pageCount}
            isLoading={docs.isLoading}
            isSaving={modals.isSaving}
            isMobile={isMobile}
            canManageDocuments={canManageDocuments}
            hasActiveFilters={docs.hasActiveFilters}
            onResetFilters={docs.resetAllFilters}
            onAddDocument={modals.openNewChoice}
            onOpenDetail={modals.setDetailRecord}
            onOpenDocument={modals.openDocument}
            onRequestMutation={modals.requestMutation}
            onPrevPage={() => docs.setPage((current) => Math.max(1, current - 1))}
            onNextPage={() => docs.setPage((current) => Math.min(docs.pageCount, current + 1))}
          />
        </section>
      </div>

      <MpkDetailModal
        record={modals.detailRecord}
        onClose={() => modals.setDetailRecord(null)}
        onOpenDocument={modals.openDocument}
      />

      <MpkFormModal
        formMode={modals.formMode}
        editingRecord={modals.editingRecord}
        fields={modals.fields}
        onChangeFields={modals.setFields}
        sourceOptions={modals.sourceOptions}
        versionSourceId={modals.versionSourceId}
        onChangeVersionSourceId={modals.setVersionSourceId}
        versionPassword={modals.versionPassword}
        onChangeVersionPassword={modals.setVersionPassword}
        isSaving={modals.isSaving}
        onSelectNew={() => modals.setFormMode('new')}
        onSelectVersion={() => void modals.openVersionMode()}
        onSubmit={(event) => void modals.submitDocumentForm(event)}
        onClose={modals.resetForm}
      />

      <MpkSecurityModals
        secureOpenRecord={modals.secureOpenRecord}
        secureOpenPassword={modals.secureOpenPassword}
        onChangeSecureOpenPassword={modals.setSecureOpenPassword}
        secureOpenError={modals.secureOpenError}
        onSubmitSecureOpen={(event) => void modals.submitSecureOpen(event)}
        onCloseSecureOpen={modals.closeSecureOpen}
        secureMutation={modals.secureMutation}
        secureMutationPassword={modals.secureMutationPassword}
        onChangeSecureMutationPassword={modals.setSecureMutationPassword}
        secureMutationError={modals.secureMutationError}
        onExecuteSecureMutation={(event) => void modals.executeSecureMutation(event)}
        onCloseSecureMutation={modals.closeSecureMutation}
        pendingAction={modals.pendingAction}
        onRunPendingAction={(event) => void modals.runPendingAction(event)}
        onClosePendingAction={() => modals.setPendingAction(null)}
        isSaving={modals.isSaving}
      />
    </main>
  );
}
