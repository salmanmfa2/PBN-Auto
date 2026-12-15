import { useNavigate } from 'react-router-dom';
import { useMenuAccess } from '../../contexts/MenuAccessContext';
import { useViewport } from '../../hooks/useViewport';
import { CandidateConfirmModal } from './components/CandidateConfirmModal';
import { CandidateEditModal } from './components/CandidateEditModal';
import { CandidateFinderModal } from './components/CandidateFinderModal';
import { CandidateHeader } from './components/CandidateHeader';
import { CandidateShortlistPanel } from './components/CandidateShortlistPanel';
import { CandidateWorkspaceModal } from './components/CandidateWorkspaceModal';
import { CandidateWorkspaceSidebar } from './components/CandidateWorkspaceSidebar';
import { useCandidatePreparation } from './hooks/useCandidatePreparation';

export function CandidatePreparationWorkspace() {
  const navigate = useNavigate();
  const { isMobile, isTablet } = useViewport();
  const { canEdit } = useMenuAccess();
  const canEditWorkspaces = canEdit('penyusunan-kandidat');
  const cp = useCandidatePreparation();
  const isCompactViewport = isMobile || isTablet;

  return (
    <main className="min-h-screen bg-surface-950 px-3 pb-16 pt-4 text-slate-100 sm:px-6 md:pt-24">
      <div className="mx-auto max-w-[1728px] space-y-6">
        <CandidateHeader
          isLoadingWorkspaces={cp.isLoadingWorkspaces}
          canEditWorkspaces={canEditWorkspaces}
          onNavigateHome={() => navigate('/')}
          onReload={() => void cp.loadWorkspaces()}
          onCreateWorkspace={cp.openCreateWorkspaceModal}
        />

        {cp.error && (
          <div role="alert" className="flex items-center justify-between gap-3 rounded-xl border border-rose-500/40 bg-rose-950/30 px-4 py-3 text-sm text-rose-200">
            <span>{cp.error}</span>
            <button
              type="button"
              onClick={() => cp.setError(null)}
              aria-label="Tutup pesan kesalahan"
              className="rounded-lg p-1 text-rose-300 hover:bg-rose-900/40"
            >
              ✕
            </button>
          </div>
        )}

        {cp.notice && (
          <div role="status" className="flex items-center justify-between gap-3 rounded-xl border border-emerald-500/40 bg-emerald-950/30 px-4 py-3 text-sm text-emerald-200">
            <span>{cp.notice}</span>
            <button
              type="button"
              onClick={() => cp.setNotice(null)}
              aria-label="Tutup notifikasi"
              className="rounded-lg p-1 text-emerald-300 hover:bg-emerald-900/40"
            >
              ✕
            </button>
          </div>
        )}

        <div className="grid gap-6 xl:grid-cols-[minmax(300px,360px)_minmax(0,1fr)]">
          <CandidateWorkspaceSidebar
            workspaces={cp.workspaces}
            filteredWorkspaces={cp.filteredWorkspaces}
            activeWorkspace={cp.activeWorkspace}
            activeWorkspaceId={cp.activeWorkspaceId}
            workspaceFilter={cp.workspaceFilter}
            onChangeFilter={cp.setWorkspaceFilter}
            isLoadingWorkspaces={cp.isLoadingWorkspaces}
            canEditWorkspaces={canEditWorkspaces}
            isCompactViewport={isCompactViewport}
            showMobileWorkspaceList={cp.showMobileWorkspaceList}
            onToggleMobileWorkspaceList={() => cp.setShowMobileWorkspaceList((prev) => !prev)}
            onSelectWorkspace={(workspaceId) => {
              cp.setActiveWorkspaceId(workspaceId);
              if (isCompactViewport) cp.setShowMobileWorkspaceList(false);
            }}
            onCreateWorkspace={cp.openCreateWorkspaceModal}
            onEditWorkspace={cp.openEditWorkspaceModal}
            onDeleteWorkspace={(workspace) => cp.setConfirmAction({ type: 'delete-workspace', workspace })}
          />

          <CandidateShortlistPanel
            activeWorkspace={cp.activeWorkspace}
            candidates={cp.candidates}
            canEditWorkspaces={canEditWorkspaces}
            isLoadingCandidates={cp.isLoadingCandidates}
            isSavingCandidate={cp.isSavingCandidate}
            isExporting={cp.isExporting}
            onCreateWorkspace={cp.openCreateWorkspaceModal}
            onEditWorkspace={cp.openEditWorkspaceModal}
            onOpenFinder={() => cp.setIsFinderModalOpen(true)}
            onExportWorkspace={() => void cp.exportWorkspace()}
            onEditCandidate={cp.openCandidateEditModal}
            onRemoveCandidate={(candidate) => cp.setConfirmAction({ type: 'remove-candidate', candidate })}
          />
        </div>
      </div>

      <CandidateWorkspaceModal
        isOpen={cp.isWorkspaceModalOpen}
        editingWorkspaceId={cp.editingWorkspaceId}
        workspaceForm={cp.workspaceForm}
        isSaving={cp.isSavingWorkspace}
        onChangeForm={cp.setWorkspaceForm}
        onSubmit={(event) => void cp.handleWorkspaceSubmit(event)}
        onClose={cp.closeWorkspaceModal}
      />

      <CandidateFinderModal
        isOpen={cp.isFinderModalOpen}
        activeWorkspace={cp.activeWorkspace}
        canEditWorkspaces={canEditWorkspaces}
        candidatesCount={cp.candidates.length}
        selectedEmployeeIds={cp.selectedEmployeeIds}
        selectionDisabled={cp.isSavingCandidate || cp.isLoadingCandidates}
        onSelectEmployee={(employee) => void cp.addCandidate(employee)}
        onClose={() => cp.setIsFinderModalOpen(false)}
      />

      <CandidateEditModal
        candidate={cp.candidateEditCandidate}
        draft={cp.candidateEditDraft}
        isSaving={cp.isSavingCandidate}
        onChangeDraft={cp.setCandidateEditDraft}
        onSubmit={(event) => void cp.handleSaveCandidateEdit(event)}
        onClose={cp.closeCandidateEditModal}
      />

      <CandidateConfirmModal
        confirmAction={cp.confirmAction}
        isDeleting={cp.isDeleting}
        onConfirm={() => void cp.executeConfirmAction()}
        onClose={() => cp.setConfirmAction(null)}
      />
    </main>
  );
}
