import type { MutationEselonChoice, MutationWorkspace } from '../../../types';
import { formatWorkspaceDate, type MutationWorkspaceStatus } from '../utils/mutationHelpers';
import { MutationWorkspaceModal } from './MutationWorkspaceModal';

interface MutationWorkspaceStepProps {
  eselonChoice: MutationEselonChoice;
  workspaces: MutationWorkspace[];
  workspaceLoading: boolean;
  workspaceError: string | null;
  showCreateWorkspace: boolean;
  editingWorkspace: MutationWorkspace | null;
  workspaceTitle: string;
  setWorkspaceTitle: (value: string) => void;
  workspaceTmt: string;
  setWorkspaceTmt: (value: string) => void;
  workspaceDescription: string;
  setWorkspaceDescription: (value: string) => void;
  workspaceStatus: MutationWorkspaceStatus;
  setWorkspaceStatus: (value: MutationWorkspaceStatus) => void;
  onOpenCreate: () => void;
  onOpenDraft: (workspace: MutationWorkspace) => void;
  onOpenEdit: (workspace: MutationWorkspace) => void;
  onDelete: (workspace: MutationWorkspace) => void;
  onDismissBackdrop: () => void;
  onCancelModal: () => void;
  onSaveModal: () => void;
}

/** Step 2: Workspace list and management table for the chosen Eselon level. */
export function MutationWorkspaceStep({
  eselonChoice,
  workspaces,
  workspaceLoading,
  workspaceError,
  showCreateWorkspace,
  editingWorkspace,
  workspaceTitle,
  setWorkspaceTitle,
  workspaceTmt,
  setWorkspaceTmt,
  workspaceDescription,
  setWorkspaceDescription,
  workspaceStatus,
  setWorkspaceStatus,
  onOpenCreate,
  onOpenDraft,
  onOpenEdit,
  onDelete,
  onDismissBackdrop,
  onCancelModal,
  onSaveModal,
}: MutationWorkspaceStepProps) {
  return (
    <section>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold text-slate-200">Workspace {eselonChoice}</h2>
          <p className="mt-1 text-sm text-slate-400">
            {eselonChoice === 'Administrator' ? 'Eselon III · Sitasi Es.III' : 'Eselon IV · Sitasi Es.IV'}
          </p>
        </div>
        <button type="button" onClick={onOpenCreate} className="btn-primary">
          + Add new workspace
        </button>
      </div>

      {workspaceError && (
        <div role="alert" className="mb-3 rounded-lg border border-rose-700/50 bg-rose-950/20 p-3 text-sm text-rose-200">
          {workspaceError}
        </div>
      )}
      {workspaceLoading ? (
        <div className="rounded-xl border border-surface-700 bg-surface-900 p-5 text-sm text-slate-400">
          Memuat workspace…
        </div>
      ) : workspaces.length === 0 ? (
        <div className="rounded-xl border border-surface-700 bg-surface-900 p-6 text-sm text-slate-400">
          Belum ada workspace untuk {eselonChoice}.
        </div>
      ) : (
        <div className="overflow-x-auto rounded-xl border border-surface-700">
          <table className="min-w-full border-collapse text-sm">
            <thead className="bg-surface-900 text-xs uppercase tracking-wide text-slate-400">
              <tr>
                {['No', 'Title', 'TMT', 'Date Created', 'Description', 'Status', 'Action'].map((column) => (
                  <th key={column} className="border-b border-surface-700 px-4 py-3 text-left font-semibold">
                    {column}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-surface-800">
              {workspaces.map((workspace, index) => (
                <tr key={workspace.id} className="bg-surface-950/60 hover:bg-surface-900/80">
                  <td className="whitespace-nowrap px-4 py-3 text-slate-400">{index + 1}</td>
                  <td className="min-w-52 px-4 py-3">
                    <button
                      type="button"
                      onClick={() => onOpenDraft(workspace)}
                      className="font-semibold text-slate-100 hover:text-brand-300"
                    >
                      {workspace.title}
                    </button>
                  </td>
                  <td className="whitespace-nowrap px-4 py-3 text-slate-300">
                    {formatWorkspaceDate(workspace.tmt)}
                  </td>
                  <td className="whitespace-nowrap px-4 py-3 text-slate-400">
                    {new Date(workspace.created_at).toLocaleString('id-ID')}
                  </td>
                  <td className="min-w-56 px-4 py-3 text-slate-400">
                    {workspace.description || '—'}
                  </td>
                  <td className="whitespace-nowrap px-4 py-3">
                    <span className={`rounded-full px-2.5 py-1 text-xs font-medium ${
                      workspace.status === 'Aktif'
                        ? 'bg-emerald-500/10 text-emerald-300'
                        : 'bg-slate-700/70 text-slate-300'
                    }`}>
                      {workspace.status}
                    </span>
                  </td>
                  <td className="whitespace-nowrap px-4 py-3">
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        aria-label={`Edit workspace ${workspace.title}`}
                        title="Edit workspace"
                        onClick={() => onOpenEdit(workspace)}
                        className="inline-flex size-9 items-center justify-center rounded-lg border border-sky-500/30 bg-sky-500/10 text-sky-300 transition hover:border-sky-400/50 hover:bg-sky-500/20 hover:text-sky-200"
                      >
                        <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className="size-4">
                          <path d="M12 20h9" />
                          <path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L8 18l-4 1 1-4Z" />
                        </svg>
                      </button>
                      <button
                        type="button"
                        aria-label={`Hapus workspace ${workspace.title}`}
                        title="Hapus workspace"
                        onClick={() => onDelete(workspace)}
                        disabled={workspaceLoading}
                        className="inline-flex size-9 items-center justify-center rounded-lg border border-rose-500/30 bg-rose-500/10 text-rose-300 transition hover:border-rose-400/50 hover:bg-rose-500/20 hover:text-rose-200 disabled:cursor-not-allowed disabled:opacity-50"
                      >
                        <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className="size-4">
                          <path d="M3 6h18" />
                          <path d="M8 6V3h8v3m-9 0 1 15h8l1-15" />
                          <path d="M10 10v7m4-7v7" />
                        </svg>
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <MutationWorkspaceModal
        isOpen={showCreateWorkspace}
        editingWorkspace={editingWorkspace}
        workspaceTitle={workspaceTitle}
        setWorkspaceTitle={setWorkspaceTitle}
        workspaceTmt={workspaceTmt}
        setWorkspaceTmt={setWorkspaceTmt}
        workspaceDescription={workspaceDescription}
        setWorkspaceDescription={setWorkspaceDescription}
        workspaceStatus={workspaceStatus}
        setWorkspaceStatus={setWorkspaceStatus}
        workspaceLoading={workspaceLoading}
        onDismissBackdrop={onDismissBackdrop}
        onCancel={onCancelModal}
        onSave={onSaveModal}
      />
    </section>
  );
}
