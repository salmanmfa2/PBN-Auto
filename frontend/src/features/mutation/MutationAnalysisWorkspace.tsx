import { useNavigate } from 'react-router-dom';
import { useMutationAnalysis } from './hooks/useMutationAnalysis';
import type { WorkflowStep } from './utils/mutationHelpers';
import { MutationEselonStep } from './components/MutationEselonStep';
import { MutationWorkspaceStep } from './components/MutationWorkspaceStep';
import { MutationDraftStep } from './components/MutationDraftStep';

/** Three-step workspace orchestrator for mutation and promotion analysis. */
export default function MutationAnalysisWorkspace() {
  const navigate = useNavigate();
  const m = useMutationAnalysis();

  return (
    <main className="min-h-screen overflow-x-hidden bg-surface-950 px-3 pb-12 pt-4 text-slate-100 sm:px-6 md:pt-24">
      <div className="mx-auto max-w-[1728px]">
        <header className="mb-6 flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="mb-2 flex items-center gap-2">
              <button
                type="button"
                onClick={() => navigate('/')}
                className="hidden text-sm text-slate-400 hover:text-slate-200 md:inline"
              >
                Beranda
              </button>
              <span className="hidden text-slate-600 md:inline">/</span>
              <span className="text-sm text-slate-300">Analisis Mutasi/Promosi</span>
              <span className="rounded-full border border-amber-500/30 bg-amber-500/10 px-2 py-0.5 text-xs text-amber-300">
                Experimental
              </span>
            </div>
            <h1 className="text-2xl font-semibold text-slate-100">Analisis Mutasi/Promosi</h1>
          </div>
          {m.step > 1 && (
            <button
              type="button"
              onClick={m.resetWorkflow}
              className="rounded-lg border border-surface-700 px-3 py-2 text-sm text-slate-300 hover:bg-surface-800"
            >
              Mulai ulang
            </button>
          )}
        </header>

        <nav className="mb-6 grid grid-cols-3 gap-2" aria-label="Langkah alur">
          {[1, 2, 3].map((number) => (
            <button
              key={number}
              type="button"
              disabled={number > m.step}
              onClick={() => m.setStep(number as WorkflowStep)}
              className={`rounded-xl border px-2 py-2.5 text-xs font-medium sm:px-3 sm:py-3 sm:text-sm ${
                m.step === number
                  ? 'border-brand-500/50 bg-brand-500/10 text-slate-100'
                  : number < m.step
                    ? 'border-surface-700 bg-surface-900 text-slate-300'
                    : 'border-surface-800 bg-surface-950 text-slate-600'
              }`}
            >
              <span className="sm:hidden">
                {number}. {number === 1 ? 'Upload' : number === 2 ? 'Olah' : 'Hasil'}
              </span>
              <span className="hidden sm:inline">Langkah {number}</span>
            </button>
          ))}
        </nav>

        {m.step === 1 && <MutationEselonStep onChooseEselon={m.chooseEselon} />}

        {m.step === 2 && m.eselonChoice && (
          <MutationWorkspaceStep
            eselonChoice={m.eselonChoice}
            workspaces={m.workspaces}
            workspaceLoading={m.workspaceLoading}
            workspaceError={m.workspaceError}
            showCreateWorkspace={m.showCreateWorkspace}
            editingWorkspace={m.editingWorkspace}
            workspaceTitle={m.workspaceTitle}
            setWorkspaceTitle={m.setWorkspaceTitle}
            workspaceTmt={m.workspaceTmt}
            setWorkspaceTmt={m.setWorkspaceTmt}
            workspaceDescription={m.workspaceDescription}
            setWorkspaceDescription={m.setWorkspaceDescription}
            workspaceStatus={m.workspaceStatus}
            setWorkspaceStatus={m.setWorkspaceStatus}
            onOpenCreate={m.openCreateWorkspace}
            onOpenDraft={(workspace) => void m.openDraft(workspace)}
            onOpenEdit={m.openEditWorkspace}
            onDelete={(workspace) => void m.deleteWorkspace(workspace)}
            onDismissBackdrop={() => m.setShowCreateWorkspace(false)}
            onCancelModal={m.closeWorkspaceModal}
            onSaveModal={() => void m.saveWorkspace()}
          />
        )}

        {m.step === 3 && m.eselonChoice && (
          <MutationDraftStep
            eselonChoice={m.eselonChoice}
            activeWorkspace={m.activeWorkspace}
            activeWorkspaceTab={m.activeWorkspaceTab}
            setActiveWorkspaceTab={m.setActiveWorkspaceTab}
            cleaningMode={m.cleaningMode}
            workspacePreview={m.workspacePreview}
            workspaceError={m.workspaceError}
            datasetError={m.dataset.error}
            datasetStatus={m.dataset.status}
            activeAutoCleanMode={m.dataset.activeAutoCleanMode}
            rawPreview={m.rawPreview}
            lookupLoading={m.lookupLoading}
            lookupResult={m.lookupResult}
            approved={m.approved}
            showPreviewPopup={m.showPreviewPopup}
            manualCategoryDrafts={m.manualCategoryDrafts}
            categorySaving={m.categorySaving}
            categorySaveMessage={m.categorySaveMessage}
            onUpload={(file) => void m.handleUpload(file)}
            onOpenPreviewPopup={() => m.setShowPreviewPopup(true)}
            onClosePreviewPopup={() => m.setShowPreviewPopup(false)}
            onToggleApproved={m.setApproved}
            onUpdateManualCategory={m.updateManualCategoryDraft}
            onSaveManualCategories={() => void m.saveManualCategories()}
          />
        )}
      </div>
    </main>
  );
}
