import { AgendaDetailCard } from './components/AgendaDetailCard';
import { AgendaHistoryList } from './components/AgendaHistoryList';
import { CreateAgendaModal } from './components/CreateAgendaModal';
import { DocumentPreviewModal } from './components/DocumentPreviewModal';
import { PelantikanGuardState } from './components/PelantikanGuardState';
import { PelantikanHeader } from './components/PelantikanHeader';
import { RosterSection } from './components/RosterSection';
import { WorkbookUploadCard } from './components/WorkbookUploadCard';
import { usePelantikanWorkspace } from './hooks/usePelantikanWorkspace';

interface PelantikanWorkspaceProps {
  agendaId?: string;
}

export function PelantikanWorkspace({ agendaId }: PelantikanWorkspaceProps) {
  const {
    user,
    isMobile,
    canEditAgenda,
    visibleError,
    columnResize,
    agendaState,
    workbook,
    selection,
    documents,
    handleCancelEdit,
    handleResetColumnWidths,
    handleLoginRedirect,
    handleBackToHistory,
  } = usePelantikanWorkspace(agendaId);

  if (!user) {
    return (
      <PelantikanGuardState
        variant="unauthenticated"
        onAction={handleLoginRedirect}
      />
    );
  }

  if (!agendaState.isLoading && agendaId && !agendaState.agenda) {
    return (
      <PelantikanGuardState
        variant="not_found"
        error={agendaState.error}
        onAction={handleBackToHistory}
      />
    );
  }

  return (
    <main className="pelantikan-page relative isolate min-h-screen bg-surface-950 px-3 pb-14 pt-4 text-slate-100 sm:px-6 md:pt-24 lg:pt-28">
      <div
        className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(ellipse_80%_40%_at_50%_-5%,rgba(14,165,233,0.10),transparent)]"
        aria-hidden="true"
      />

      <div className="mx-auto w-full max-w-[1800px]">
        <PelantikanHeader
          agendaId={agendaId}
          canEditAgenda={canEditAgenda}
          onNavigateBack={agendaState.navigateBack}
          onCreateAgenda={agendaState.openCreateModal}
        />

        {(visibleError || agendaState.notice) && (
          <div
            role={visibleError ? 'alert' : 'status'}
            className={`mb-5 rounded-xl border px-4 py-3 text-sm ${
              visibleError
                ? 'border-rose-500/35 bg-rose-500/10 text-rose-200'
                : 'border-emerald-500/35 bg-emerald-500/10 text-emerald-200'
            }`}
          >
            {visibleError ?? agendaState.notice}
          </div>
        )}

        {agendaState.isLoading ? (
          <div className="pel-panel rounded-2xl border border-slate-800 bg-slate-900/75 p-10 text-center text-sm text-slate-400">
            Memuat agenda…
          </div>
        ) : agendaId ? (
          <div className="space-y-6">
            <AgendaDetailCard
              agenda={agendaState.agenda}
              fields={agendaState.fields}
              canEditAgenda={canEditAgenda}
              isEditing={agendaState.isEditingAgenda}
              isSaving={agendaState.isSaving}
              isDeleting={agendaState.isDeleting}
              onStartEdit={() => agendaState.setIsEditingAgenda(true)}
              onCancelEdit={handleCancelEdit}
              onDelete={() => void agendaState.deleteAgenda()}
              onSubmit={(event) => void agendaState.saveAgenda(event)}
              onChangeField={agendaState.updateFields}
            />

            <WorkbookUploadCard
              agenda={agendaState.agenda}
              canEditAgenda={canEditAgenda}
              isEditingAgenda={agendaState.isEditingAgenda}
              isSaving={agendaState.isSaving}
              isLoadingSheets={workbook.isLoadingSheets}
              isUploading={workbook.isUploading}
              selectedFile={workbook.selectedFile}
              availableSheets={workbook.availableSheets}
              selectedSheet={workbook.selectedSheet}
              selectedSheets={workbook.selectedSheets}
              importStrategy={workbook.importStrategy}
              onChangeStrategy={workbook.changeImportStrategy}
              onSelectFile={workbook.selectWorkbookFile}
              onSelectSheet={workbook.setSelectedSheet}
              onToggleSheet={workbook.toggleSelectedSheet}
              onUpload={() => void workbook.uploadWorkbook()}
            />

            {agendaState.agenda && agendaState.agenda.people.length > 0 && (
              <RosterSection
                isMobile={isMobile}
                totalPeopleCount={agendaState.agenda.people.length}
                visiblePeople={selection.visiblePeople}
                choices={selection.choices}
                selectedCount={selection.selectedCount}
                matchedCount={selection.matchedCount}
                duplicateCount={selection.duplicateCount}
                unmatchedCount={selection.unmatchedCount}
                choicesDirty={selection.choicesDirty}
                isLiteView={columnResize.isLiteView}
                canEditAgenda={canEditAgenda}
                selectableCount={selection.selectableCount}
                selectedSelectableCount={selection.selectedSelectableCount}
                isSaving={selection.isSavingChoices}
                isExportingMonitoring={documents.isExportingMonitoring}
                matchingFilter={selection.matchingFilter}
                modalityFilter={selection.modalityFilter}
                visibleRosterColumnKeys={columnResize.visibleRosterColumnKeys}
                visibleRosterColumnWidths={columnResize.visibleRosterColumnWidths}
                visibleRosterTableWidth={columnResize.visibleRosterTableWidth}
                setRosterTableElement={columnResize.setRosterTableElement}
                onToggleLiteView={columnResize.toggleLiteView}
                onResetColumnWidths={handleResetColumnWidths}
                onSelectAll={selection.selectAllSelectable}
                onDeselectAll={selection.deselectAllSelectable}
                onSaveChoices={() => void selection.saveChoices()}
                onOpenPreview={documents.openPreview}
                onExportMonitoring={() => void documents.exportMonitoring()}
                onMatchingFilterChange={selection.setMatchingFilter}
                onModalityFilterChange={selection.setModalityFilter}
                onStartResize={columnResize.startColumnResize}
                onMoveResize={columnResize.moveColumnResize}
                onFinishResize={columnResize.finishColumnResize}
                onKeyDownResize={columnResize.handleColumnResizeKeyDown}
                onChangeChoice={selection.changeChoice}
              />
            )}
          </div>
        ) : (
          <AgendaHistoryList
            agendas={agendaState.agendas}
            canEditAgenda={canEditAgenda}
            deletingHistoryAgendaId={agendaState.deletingHistoryAgendaId}
            onCreateFirst={agendaState.openCreateModal}
            onOpenAgenda={agendaState.openAgendaDetail}
            onDeleteAgenda={(item) => void agendaState.deleteHistoryAgenda(item)}
          />
        )}

        <CreateAgendaModal
          isOpen={!agendaId && agendaState.isCreateModalOpen}
          fields={agendaState.fields}
          canEditAgenda={canEditAgenda}
          isSaving={agendaState.isSaving}
          error={agendaState.error}
          onClose={agendaState.closeCreateModal}
          onSubmit={(event) => void agendaState.createAgenda(event)}
          onChangeField={agendaState.updateFields}
        />

        <DocumentPreviewModal
          isOpen={Boolean(agendaId && agendaState.agenda && documents.isPreviewOpen)}
          previewGroups={documents.previewGroups}
          choices={selection.choices}
          excludedDocumentKeys={documents.excludedDocumentKeys}
          selectedGroupCount={documents.selectedDownloadGroups.length}
          selectedPersonCount={documents.selectedDownloadPersonIds.length}
          canEditAgenda={canEditAgenda}
          choicesDirty={selection.choicesDirty}
          isSaving={selection.isSavingChoices}
          isGenerating={documents.isGenerating}
          isGeneratingAppendix={documents.isGeneratingAppendix}
          error={agendaState.error}
          notice={agendaState.notice}
          onClose={documents.closePreview}
          onToggleDocumentDownload={documents.toggleDocumentDownload}
          onSaveChoices={() => void selection.saveChoices()}
          onGenerateAppendix={() => void documents.generateAppendix()}
          onGenerateDocuments={() => void documents.generateDocuments()}
        />
      </div>
    </main>
  );
}
