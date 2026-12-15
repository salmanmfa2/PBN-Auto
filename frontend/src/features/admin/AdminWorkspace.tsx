import { useEffect, useRef, useState } from 'react';
import { useAuth } from '../../contexts/AuthContext';
import { useMenuAccess } from '../../contexts/MenuAccessContext';
import { useViewport } from '../../hooks/useViewport';
import { TemplateStudioTab } from '../templates/TemplateStudioTab';
import { AdminAccountDirectoryCard } from './components/AdminAccountDirectoryCard';
import { AdminAccountFormCard } from './components/AdminAccountFormCard';
import { AdminAuthMenuTab } from './components/AdminAuthMenuTab';
import { AdminDatabaseModal } from './components/AdminDatabaseModal';
import { AdminDatabaseTab } from './components/AdminDatabaseTab';
import { AdminFeedbackTab } from './components/AdminFeedbackTab';
import { AdminHeader } from './components/AdminHeader';
import { AdminLegacyUploadCard } from './components/AdminLegacyUploadCard';
import { AdminSidebarNav } from './components/AdminSidebarNav';
import { useAdminAccounts } from './hooks/useAdminAccounts';
import { useAdminDatabase } from './hooks/useAdminDatabase';
import { useAdminFeedback } from './hooks/useAdminFeedback';
import { useAdminMenuAccess } from './hooks/useAdminMenuAccess';
import type { AdminTab } from './utils/adminConstants';

export function AdminWorkspace() {
  const { user: currentUser } = useAuth();
  const { isMobile } = useViewport();
  const { policies: menuPolicies, reload: reloadMenuPolicies } = useMenuAccess();

  const isGodUser = currentUser?.auth_level === 4;
  const canManageAdmin = currentUser?.auth_level === 3 || currentUser?.auth_level === 4;
  const canViewAdminTools = currentUser?.auth_level === 2 || canManageAdmin;

  const hasUserSelectedTab = useRef(false);
  const [activeTab, setActiveTab] = useState<AdminTab>(canManageAdmin ? 'accounts' : 'feedback');
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    if (!hasUserSelectedTab.current && canManageAdmin && activeTab === 'feedback') {
      setActiveTab('accounts');
    }
  }, [canManageAdmin, activeTab]);

  const selectTab = (tab: AdminTab) => {
    hasUserSelectedTab.current = true;
    setActiveTab(tab);
  };

  const accounts = useAdminAccounts({ canManageAdmin, currentUser, setError, setNotice });
  const feedback = useAdminFeedback({ canViewAdminTools, setError, setNotice });
  const database = useAdminDatabase({ canManageAdmin, canViewAdminTools, setError, setNotice });
  const menuAccess = useAdminMenuAccess({ menuPolicies, reloadMenuPolicies, setNotice });

  return (
    <main className="admin-page relative isolate min-h-screen bg-surface-950 px-3 pb-16 pt-4 text-slate-100 sm:px-4 md:px-8 md:pt-24">
      <div
        className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(ellipse_75%_40%_at_50%_-5%,rgba(14,165,233,0.12),transparent)]"
        aria-hidden="true"
      />

      <div className="mx-auto max-w-7xl space-y-6">
        <AdminHeader
          currentUser={currentUser}
          canManageAdmin={canManageAdmin}
          usersCount={accounts.users.length}
          activeUsersCount={accounts.activeUsersCount}
          feedbackCount={feedback.feedbackItems.length}
          sourceSyncStatus={database.sourceSyncStatus}
        />

        {(error || notice) && (
          <div
            role={error ? 'alert' : 'status'}
            className={`flex items-start justify-between gap-3 rounded-xl border px-4 py-3 text-sm font-medium ${
              error
                ? 'border-rose-700/50 bg-rose-900/20 text-rose-200'
                : 'border-emerald-700/50 bg-emerald-900/20 text-emerald-200'
            }`}
          >
            <div className="flex items-start gap-2.5">
              {error ? (
                <svg aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0 text-rose-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01M10.29 3.86l-7.5 13A1 1 0 003.65 18h16.7a1 1 0 00.86-1.5l-7.5-13a1 1 0 00-1.72 0z" />
                </svg>
              ) : (
                <svg aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                </svg>
              )}
              <span>{error ?? notice}</span>
            </div>
            <button
              type="button"
              onClick={() => { setError(null); setNotice(null); }}
              aria-label="Tutup notifikasi"
              className="rounded-lg p-1 text-xs opacity-75 transition hover:opacity-100"
            >
              ✕
            </button>
          </div>
        )}

        <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
          <AdminSidebarNav
            activeTab={activeTab}
            canManageAdmin={canManageAdmin}
            canViewAdminTools={canViewAdminTools}
            isGodUser={isGodUser}
            usersCount={accounts.users.length}
            feedbackCount={feedback.feedbackItems.length}
            modifiedMenuCount={menuAccess.modifiedMenuKeys.size}
            onSelectTab={selectTab}
          />

          <div className="space-y-6 lg:col-span-9">
            {activeTab === 'accounts' && (
              canManageAdmin ? (
                <div className="grid gap-6 xl:grid-cols-12">
                  <AdminAccountFormCard
                    isGodUser={isGodUser}
                    editingUser={accounts.editingUser}
                    form={accounts.form}
                    showPassword={accounts.showPassword}
                    isSaving={accounts.isSaving}
                    onChangeForm={accounts.setForm}
                    onToggleShowPassword={() => accounts.setShowPassword((prev) => !prev)}
                    onSubmit={(event) => void accounts.submitUser(event)}
                    onResetForm={accounts.resetForm}
                  />
                  <AdminAccountDirectoryCard
                    users={accounts.users}
                    filteredUsers={accounts.filteredUsers}
                    currentUser={currentUser}
                    editingUser={accounts.editingUser}
                    isLoading={accounts.isLoading}
                    isMobile={isMobile}
                    userSearch={accounts.userSearch}
                    userRoleFilter={accounts.userRoleFilter}
                    userStatusFilter={accounts.userStatusFilter}
                    onChangeSearch={accounts.setUserSearch}
                    onChangeRoleFilter={accounts.setUserRoleFilter}
                    onChangeStatusFilter={accounts.setUserStatusFilter}
                    onResetFilters={accounts.resetUserFilters}
                    onEdit={accounts.startEditing}
                    onRemove={(account) => void accounts.removeUser(account)}
                  />
                </div>
              ) : (
                <section className="admin-card card p-6">
                  <h2 className="font-semibold">Manajemen Akun</h2>
                  <p className="mt-2 text-sm text-slate-400">
                    Pengelolaan akun hanya tersedia untuk Super Admin (level 3) dan God User (level 4).
                  </p>
                </section>
              )
            )}

            {activeTab === 'feedback' && (
              <AdminFeedbackTab
                feedbackItems={feedback.feedbackItems}
                filteredFeedback={feedback.filteredFeedback}
                feedbackMenuOptions={feedback.feedbackMenuOptions}
                feedbackSearch={feedback.feedbackSearch}
                feedbackMenuFilter={feedback.feedbackMenuFilter}
                isLoadingFeedback={feedback.isLoadingFeedback}
                isClearingFeedback={feedback.isClearingFeedback}
                deletingFeedbackId={feedback.deletingFeedbackId}
                isMobile={isMobile}
                onChangeSearch={feedback.setFeedbackSearch}
                onChangeMenuFilter={feedback.setFeedbackMenuFilter}
                onResetFilters={feedback.resetFeedbackFilters}
                onRemoveFeedback={(item) => void feedback.removeFeedback(item)}
                onClearFeedback={() => void feedback.clearFeedback()}
              />
            )}

            {activeTab === 'database' && canViewAdminTools && (
              <AdminDatabaseTab
                canManageAdmin={canManageAdmin}
                isBusyDatabaseDialog={database.isApplyingDatabaseChange || database.isPreviewingDatabaseChange}
                isLoadingSourceSync={database.isLoadingSourceSync}
                sourceSyncError={database.sourceSyncError}
                sourceSyncStatus={database.sourceSyncStatus}
                onOpenDatabaseDialog={database.openDatabaseDialog}
                onRefreshSourceSyncStatus={() => void database.refreshSourceSyncStatus()}
                legacyUploadSection={
                  canManageAdmin ? (
                    <AdminLegacyUploadCard
                      legacyYear={database.legacyYear}
                      legacyQuarter={database.legacyQuarter}
                      legacyFile={database.legacyFile}
                      legacyFileInputRef={database.legacyFileInput}
                      isDraggingLegacyFile={database.isDraggingLegacyFile}
                      legacyPreview={database.legacyPreview}
                      legacyBusy={database.legacyBusy}
                      legacyError={database.legacyError}
                      onChangeYear={(y) => { database.setLegacyYear(y); database.setLegacyPreview(null); database.setLegacyError(null); }}
                      onChangeQuarter={(q) => { database.setLegacyQuarter(q); database.setLegacyPreview(null); database.setLegacyError(null); }}
                      onSelectFile={database.handleLegacyFileSelect}
                      onClearFile={() => { database.setLegacyFile(null); database.setLegacyPreview(null); database.setLegacyError(null); }}
                      onSetDragging={database.setIsDraggingLegacyFile}
                      onDropFile={database.handleLegacyDrop}
                      onClearPreview={() => database.setLegacyPreview(null)}
                      onPreview={() => void database.previewLegacyUpload()}
                      onCreate={() => void database.createLegacyUpload()}
                    />
                  ) : null
                }
              />
            )}

            {activeTab === 'template-studio' && canManageAdmin && (
              <TemplateStudioTab canEdit={canManageAdmin} />
            )}

            {activeTab === 'auth-menu' && isGodUser && (
              <AdminAuthMenuTab
                menuAccessDraft={menuAccess.menuAccessDraft}
                filteredMenuPolicies={menuAccess.filteredMenuPolicies}
                modifiedMenuKeys={menuAccess.modifiedMenuKeys}
                originalPolicyMap={menuAccess.originalPolicyMap}
                menuSearch={menuAccess.menuSearch}
                isSavingMenuAccess={menuAccess.isSavingMenuAccess}
                menuAccessError={menuAccess.menuAccessError}
                onChangeMenuSearch={menuAccess.setMenuSearch}
                onUpdateDraft={menuAccess.updateMenuAccessDraft}
                onResetDraft={menuAccess.resetMenuAccessDraft}
                onSave={() => void menuAccess.saveMenuAccess()}
              />
            )}
          </div>
        </div>
      </div>

      {database.showSourceDialog && (
        <AdminDatabaseModal
          canManageAdmin={canManageAdmin}
          isLoadingDatabaseTargets={database.isLoadingDatabaseTargets}
          databaseTargets={database.databaseTargets}
          selectedDatabaseTarget={database.selectedDatabaseTarget}
          databaseFile={database.databaseFile}
          databaseFileInputRef={database.databaseFileInput}
          isDraggingDatabaseCsv={database.isDraggingDatabaseCsv}
          databasePreview={database.databasePreview}
          isPreviewingDatabaseChange={database.isPreviewingDatabaseChange}
          isApplyingDatabaseChange={database.isApplyingDatabaseChange}
          databaseApplyFailed={database.databaseApplyFailed}
          databaseDialogError={database.databaseDialogError}
          onSelectTarget={(key) => {
            database.setSelectedDatabaseTarget(key);
            database.setDatabaseFile(null);
            database.setDatabasePreview(null);
            database.setDatabaseDialogError(null);
            database.setDatabaseApplyFailed(false);
            if (database.databaseFileInput.current) database.databaseFileInput.current.value = '';
          }}
          onRefreshTargets={() => void database.refreshDatabaseTargets()}
          onSelectFile={database.handleDatabaseFileSelect}
          onSetDragging={database.setIsDraggingDatabaseCsv}
          onDropFile={database.handleDatabaseDrop}
          onPreview={() => void database.previewDatabaseChange()}
          onApply={() => void database.applyDatabaseChange()}
          onClose={database.closeSourceDialog}
        />
      )}
    </main>
  );
}
