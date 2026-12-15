import { useNavigate } from 'react-router-dom';
import { useViewport } from '../../hooks/useViewport';
import { usePltPlhMonitoring } from './hooks/usePltPlhMonitoring';
import { PltPlhHeader } from './components/PltPlhHeader';
import { PltPlhKpiAndBanner } from './components/PltPlhKpiAndBanner';
import { PltPlhTableCard } from './components/PltPlhTableCard';
import { PltPlhFormModal } from './components/PltPlhFormModal';
import { PltPlhDialogs } from './components/PltPlhDialogs';

/** Main workspace for Plt./Plh. assignment monitoring and CRUD operations. */
export default function PltPlhWorkspace() {
  const navigate = useNavigate();
  const { isMobile } = useViewport();
  const plt = usePltPlhMonitoring();

  return (
    <div className="plt-plh-page relative isolate min-h-screen bg-surface-950 text-slate-100">
      <div
        className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(ellipse_80%_40%_at_50%_-5%,rgba(14,165,233,0.12),transparent)]"
        aria-hidden="true"
      />

      <PltPlhHeader
        recordCount={plt.records.length}
        canManageRecords={plt.canManageRecords}
        isExporting={plt.isExporting}
        isNdMenuOpen={plt.isNdMenuOpen}
        ndMenuRef={plt.ndMenuRef}
        onNavigateHome={() => navigate('/')}
        onToggleNdMenu={() => plt.setIsNdMenuOpen((isOpen) => !isOpen)}
        onSelectNdOption={() => {
          plt.setIsNdMenuOpen(false);
          plt.setIsDevelopmentDialogOpen(true);
        }}
        onExport={() => void plt.exportRecords()}
        onOpenCreate={plt.openCreateForm}
      />

      <main className="mx-auto max-w-screen-2xl space-y-6 p-4 md:p-6">
        <PltPlhKpiAndBanner
          totalCount={plt.records.length}
          aktifCount={plt.aktifCount}
          mendekatiCount={plt.mendekatiCount}
          lebihCount={plt.lebihCount}
          inaktifCount={plt.inaktifCount}
          statusFilter={plt.statusFilter}
          notifications={plt.notifications}
          loadError={plt.loadError}
          actionError={plt.actionError}
          onSelectStatus={plt.setStatusFilter}
          onRetryLoad={() => void plt.refreshRecords()}
        />

        <PltPlhTableCard
          records={plt.records}
          filteredRecords={plt.filteredRecords}
          filterTabs={plt.filterTabs}
          searchQuery={plt.searchQuery}
          statusFilter={plt.statusFilter}
          isLoading={plt.isLoading}
          isMobile={isMobile}
          isSaving={plt.isSaving}
          canManageRecords={plt.canManageRecords}
          onSearchChange={plt.setSearchQuery}
          onStatusFilterChange={plt.setStatusFilter}
          onResetFilters={() => {
            plt.setSearchQuery('');
            plt.setStatusFilter('ALL');
          }}
          onEdit={plt.startEditing}
          onToggleActive={(record) => {
            plt.setActionError(null);
            plt.setPendingAction({
              kind: 'active',
              record,
              nextActive: !record.is_active,
            });
          }}
          onDelete={(record) => {
            plt.setActionError(null);
            plt.setPendingAction({ kind: 'delete', record });
          }}
        />

        <PltPlhFormModal
          isOpen={plt.isFormOpen}
          isSaving={plt.isSaving}
          editingRecordId={plt.editingRecordId}
          actionError={plt.actionError}
          fields={plt.fields}
          setFields={plt.setFields}
          employeeSearchQuery={plt.employeeSearchQuery}
          setEmployeeSearchQuery={plt.setEmployeeSearchQuery}
          employeeOptions={plt.employeeOptions}
          isEmployeeSearchActive={plt.isEmployeeSearchActive}
          setIsEmployeeSearchActive={plt.setIsEmployeeSearchActive}
          isSearchingEmployees={plt.isSearchingEmployees}
          employeeSearchError={plt.employeeSearchError}
          activeEmployeeIndex={plt.activeEmployeeIndex}
          setActiveEmployeeIndex={plt.setActiveEmployeeIndex}
          onSelectEmployee={plt.selectEmployee}
          onSubmit={(event) => void plt.submitRecord(event)}
          onClose={plt.resetForm}
        />
      </main>

      <PltPlhDialogs
        isDevelopmentDialogOpen={plt.isDevelopmentDialogOpen}
        pendingAction={plt.pendingAction}
        isSaving={plt.isSaving}
        onCloseDevelopmentDialog={() => plt.setIsDevelopmentDialogOpen(false)}
        onCancelPendingAction={() => plt.setPendingAction(null)}
        onConfirmPendingAction={(event) => void plt.runPendingAction(event)}
      />
    </div>
  );
}
