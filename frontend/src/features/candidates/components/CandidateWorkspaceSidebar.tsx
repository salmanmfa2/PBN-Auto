import type { CandidatePreparationWorkspace } from '../../../types';
import { displayDate } from '../utils/candidateHelpers';
import { PriorityBadge } from './PriorityBadge';

interface CandidateWorkspaceSidebarProps {
  workspaces: CandidatePreparationWorkspace[];
  filteredWorkspaces: CandidatePreparationWorkspace[];
  activeWorkspace: CandidatePreparationWorkspace | null;
  activeWorkspaceId: string | null;
  workspaceFilter: string;
  onChangeFilter: (value: string) => void;
  isLoadingWorkspaces: boolean;
  canEditWorkspaces: boolean;
  isCompactViewport: boolean;
  showMobileWorkspaceList: boolean;
  onToggleMobileWorkspaceList: () => void;
  onSelectWorkspace: (workspaceId: string) => void;
  onCreateWorkspace: () => void;
  onEditWorkspace: (workspace: CandidatePreparationWorkspace) => void;
  onDeleteWorkspace: (workspace: CandidatePreparationWorkspace) => void;
}

export function CandidateWorkspaceSidebar({
  workspaces,
  filteredWorkspaces,
  activeWorkspace,
  activeWorkspaceId,
  workspaceFilter,
  onChangeFilter,
  isLoadingWorkspaces,
  canEditWorkspaces,
  isCompactViewport,
  showMobileWorkspaceList,
  onToggleMobileWorkspaceList,
  onSelectWorkspace,
  onCreateWorkspace,
  onEditWorkspace,
  onDeleteWorkspace,
}: CandidateWorkspaceSidebarProps) {
  return (
    <aside className="space-y-3">
      {isCompactViewport && (
        <button
          type="button"
          onClick={onToggleMobileWorkspaceList}
          aria-expanded={showMobileWorkspaceList}
          className="mobile-pill flex min-h-[42px] w-full items-center justify-between rounded-xl border border-surface-700 bg-surface-900 px-3.5 text-xs font-semibold text-slate-200 xl:hidden"
        >
          <span className="truncate">
            {activeWorkspace ? `Workspace: ${activeWorkspace.workspace_name}` : 'Daftar Workspace'}
          </span>
          <span className="shrink-0 text-sky-300">
            {showMobileWorkspaceList ? 'Tutup ▴' : `Daftar Workspace (${workspaces.length}) ▾`}
          </span>
        </button>
      )}
      <section className={`${showMobileWorkspaceList ? 'block' : 'hidden xl:block'} rounded-2xl border border-surface-700/80 bg-surface-900 p-4 shadow-sm`}>
        <div className="mb-3 flex items-center justify-between gap-2">
          <h2 className="text-sm font-semibold text-slate-100">Workspace Saya</h2>
          <span className="rounded-full border border-surface-700 bg-surface-800 px-2.5 py-0.5 text-xs font-medium text-slate-300">
            {workspaces.length}
          </span>
        </div>

        {workspaces.length > 3 && (
          <div className="mb-3">
            <input
              type="search"
              value={workspaceFilter}
              onChange={(event) => onChangeFilter(event.target.value)}
              placeholder="Filter workspace atau jabatan…"
              className="w-full rounded-lg border border-surface-700 bg-surface-950 px-3 py-1.5 text-xs text-slate-100 placeholder:text-slate-500 focus:border-brand-500 focus:outline-none"
            />
          </div>
        )}

        {isLoadingWorkspaces ? (
          <p role="status" className="py-6 text-center text-sm text-slate-400">
            Memuat daftar workspace…
          </p>
        ) : filteredWorkspaces.length === 0 ? (
          <div className="rounded-xl border border-dashed border-surface-700 bg-surface-950/60 p-5 text-center">
            <p className="text-sm text-slate-400">
              {workspaces.length === 0 ? 'Belum ada workspace.' : 'Tidak ada workspace yang cocok.'}
            </p>
            {workspaces.length === 0 && canEditWorkspaces && (
              <button
                type="button"
                onClick={onCreateWorkspace}
                className="btn-secondary mt-3 text-xs"
              >
                + Buat Workspace Pertama
              </button>
            )}
          </div>
        ) : (
          <ul className="max-h-[calc(100vh-17rem)] space-y-2.5 overflow-y-auto pr-0.5">
            {filteredWorkspaces.map((workspace) => {
              const isActive = workspace.id === activeWorkspaceId;
              return (
                <li
                  key={workspace.id}
                  className={`rounded-xl border transition ${
                    isActive
                      ? 'border-brand-500/60 bg-brand-500/10 shadow-sm'
                      : 'border-surface-700/80 bg-surface-950/80 hover:border-surface-600 hover:bg-surface-800/70'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => onSelectWorkspace(workspace.id)}
                    className="w-full p-3.5 text-left"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <span className="line-clamp-1 text-sm font-semibold text-slate-100">
                        {workspace.workspace_name}
                      </span>
                      <PriorityBadge priority={workspace.priority} />
                    </div>
                    <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-slate-400">
                      {workspace.target_jabatan}
                    </p>
                    <div className="mt-2.5 flex items-center justify-between text-[11px] text-slate-500">
                      <span>{displayDate(workspace.date)}</span>
                      <span className="rounded border border-surface-700 bg-surface-900 px-1.5 py-0.5 text-slate-300">
                        {workspace.output_style}
                      </span>
                    </div>
                  </button>

                  {canEditWorkspaces && (
                    <div className="flex items-center justify-end gap-3 border-t border-surface-800/80 px-3.5 py-2">
                      <button
                        type="button"
                        onClick={() => onEditWorkspace(workspace)}
                        className="text-xs font-medium text-slate-400 transition hover:text-sky-300"
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => onDeleteWorkspace(workspace)}
                        className="text-xs font-medium text-rose-400 transition hover:text-rose-300"
                      >
                        Hapus
                      </button>
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </aside>
  );
}
