import MutationTalentFinder from '../../../components/MutationTalentFinder';
import * as apiClient from '../../../services/api';
import type {
  CandidatePreparationWorkspace,
  MutationTalentFinderEmployee,
} from '../../../types';
import { ELIGIBLE_ESELON_IDS } from '../utils/candidateHelpers';

interface CandidateFinderModalProps {
  isOpen: boolean;
  activeWorkspace: CandidatePreparationWorkspace | null;
  canEditWorkspaces: boolean;
  candidatesCount: number;
  selectedEmployeeIds: Set<number>;
  selectionDisabled: boolean;
  onSelectEmployee: (employee: MutationTalentFinderEmployee) => void;
  onClose: () => void;
}

export function CandidateFinderModal({
  isOpen,
  activeWorkspace,
  canEditWorkspaces,
  candidatesCount,
  selectedEmployeeIds,
  selectionDisabled,
  onSelectEmployee,
  onClose,
}: CandidateFinderModalProps) {
  if (!isOpen || !activeWorkspace || !canEditWorkspaces) return null;

  return (
    <div
      className="fixed inset-0 z-[70] flex items-center justify-center bg-slate-950/80 p-3 backdrop-blur-xs sm:p-6"
      role="presentation"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="talent-finder-modal-title"
        className="flex max-h-[92dvh] w-full max-w-6xl flex-col overflow-hidden rounded-2xl border border-surface-700 bg-surface-900 shadow-2xl"
      >
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-surface-800 px-6 py-4">
          <div>
            <div className="flex flex-wrap items-center gap-2.5">
              <h2 id="talent-finder-modal-title" className="text-lg font-semibold text-slate-100">
                Tambah Kandidat
              </h2>
              <span className="rounded-full border border-brand-500/30 bg-brand-500/15 px-2.5 py-0.5 text-xs font-medium text-sky-200">
                {candidatesCount} kandidat terpilih
              </span>
            </div>
            <p className="mt-0.5 text-xs text-slate-400">
              Workspace: <span className="font-medium text-slate-200">{activeWorkspace.workspace_name}</span> · Target: {activeWorkspace.target_jabatan}
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="btn-primary rounded-xl px-4 py-2 text-sm font-semibold"
            >
              Selesai
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-4 sm:p-6">
          <MutationTalentFinder
            allowedEselonIds={ELIGIBLE_ESELON_IDS}
            onSelectEmployee={onSelectEmployee}
            searchApi={apiClient.candidatePreparationTalentFinderApi}
            selectedEmployeeIds={selectedEmployeeIds}
            selectionDisabled={selectionDisabled}
          />
        </div>
      </section>
    </div>
  );
}
