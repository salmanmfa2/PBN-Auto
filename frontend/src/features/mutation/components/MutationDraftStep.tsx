import MutationTalentFinder from '../../../components/MutationTalentFinder';
import type {
  DatasetPreview,
  MutationEselonChoice,
  MutationLookupResponse,
  MutationWorkspace,
} from '../../../types';
import {
  MUTATION_WORKSPACE_TABS,
  type MutationWorkspaceTab,
} from '../utils/mutationHelpers';
import { MutationDataLoadTab } from './MutationDataLoadTab';

interface MutationDraftStepProps {
  eselonChoice: MutationEselonChoice;
  activeWorkspace: MutationWorkspace | null;
  activeWorkspaceTab: MutationWorkspaceTab;
  setActiveWorkspaceTab: (tab: MutationWorkspaceTab) => void;
  cleaningMode: string;
  workspacePreview: DatasetPreview | null;
  workspaceError: string | null;
  datasetError: string | null;
  datasetStatus: string;
  activeAutoCleanMode: string | null;
  rawPreview: DatasetPreview | null;
  lookupLoading: boolean;
  lookupResult: MutationLookupResponse | null;
  approved: boolean;
  showPreviewPopup: boolean;
  manualCategoryDrafts: Record<number, string>;
  categorySaving: boolean;
  categorySaveMessage: string | null;
  onUpload: (file: File | undefined) => void;
  onOpenPreviewPopup: () => void;
  onClosePreviewPopup: () => void;
  onToggleApproved: (next: boolean) => void;
  onUpdateManualCategory: (rowIndex: number, value: string) => void;
  onSaveManualCategories: () => void;
}

/** Step 3: Workspace draft header, tab bar, Data Load view, Talent Finder, and roadmap tabs. */
export function MutationDraftStep({
  eselonChoice,
  activeWorkspace,
  activeWorkspaceTab,
  setActiveWorkspaceTab,
  cleaningMode,
  workspacePreview,
  workspaceError,
  datasetError,
  datasetStatus,
  activeAutoCleanMode,
  rawPreview,
  lookupLoading,
  lookupResult,
  approved,
  showPreviewPopup,
  manualCategoryDrafts,
  categorySaving,
  categorySaveMessage,
  onUpload,
  onOpenPreviewPopup,
  onClosePreviewPopup,
  onToggleApproved,
  onUpdateManualCategory,
  onSaveManualCategories,
}: MutationDraftStepProps) {
  return (
    <section className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold text-slate-200">Workspace Draft</h2>
          <p className="mt-1 text-sm text-slate-400">
            {activeWorkspace?.title} · {eselonChoice} · {cleaningMode}
          </p>
        </div>
        {workspacePreview && (
          <span className="rounded-lg border border-surface-700 bg-surface-900 px-3 py-2 text-xs text-slate-300">
            Sheet: {workspacePreview.selected_sheet}
          </span>
        )}
      </div>

      <div
        role="tablist"
        aria-label="Analisis mutasi dan promosi"
        className="flex flex-wrap gap-2 border-b border-surface-700"
      >
        {MUTATION_WORKSPACE_TABS.map((tab) => (
          <button
            key={tab.id}
            type="button"
            role="tab"
            id={`mutation-tab-${tab.id}`}
            aria-selected={activeWorkspaceTab === tab.id}
            aria-controls={`mutation-panel-${tab.id}`}
            onClick={() => setActiveWorkspaceTab(tab.id)}
            className={`rounded-t-lg border-b-2 px-4 py-3 text-sm font-medium transition ${
              activeWorkspaceTab === tab.id
                ? 'border-brand-400 bg-brand-500/10 text-brand-200'
                : 'border-transparent text-slate-400 hover:bg-surface-800/60 hover:text-slate-200'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {activeWorkspaceTab === 'data-load' ? (
        <MutationDataLoadTab
          workspaceError={workspaceError}
          datasetError={datasetError}
          datasetStatus={datasetStatus}
          activeAutoCleanMode={activeAutoCleanMode}
          cleaningMode={cleaningMode}
          rawPreview={rawPreview}
          workspacePreview={workspacePreview}
          lookupLoading={lookupLoading}
          lookupResult={lookupResult}
          approved={approved}
          showPreviewPopup={showPreviewPopup}
          manualCategoryDrafts={manualCategoryDrafts}
          categorySaving={categorySaving}
          categorySaveMessage={categorySaveMessage}
          onUpload={onUpload}
          onOpenPreviewPopup={onOpenPreviewPopup}
          onClosePreviewPopup={onClosePreviewPopup}
          onToggleApproved={onToggleApproved}
          onUpdateManualCategory={onUpdateManualCategory}
          onSaveManualCategories={onSaveManualCategories}
        />
      ) : activeWorkspaceTab === 'talent-finder' ? (
        <div
          id="mutation-panel-talent-finder"
          role="tabpanel"
          aria-labelledby="mutation-tab-talent-finder"
          className="space-y-4"
        >
          <MutationTalentFinder />
        </div>
      ) : (
        <section
          id={`mutation-panel-${activeWorkspaceTab}`}
          role="tabpanel"
          aria-labelledby={`mutation-tab-${activeWorkspaceTab}`}
          className="rounded-xl border border-surface-700 bg-surface-900 p-8 text-center"
        >
          <h3 className="text-lg font-semibold text-slate-100">
            {MUTATION_WORKSPACE_TABS.find((tab) => tab.id === activeWorkspaceTab)?.label}
          </h3>
          <p className="mt-2 text-sm text-slate-400">On development</p>
        </section>
      )}
    </section>
  );
}
