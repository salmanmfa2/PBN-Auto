import type { ReactNode } from 'react';
import { Spinner } from '../../../components/Spinner';
import type { PbnOpenDataSourceSyncStatus } from '../../../types';
import { formatSourceSyncDate } from '../utils/adminFormatters';

interface AdminDatabaseTabProps {
  canManageAdmin: boolean;
  isBusyDatabaseDialog: boolean;
  isLoadingSourceSync: boolean;
  sourceSyncError: string | null;
  sourceSyncStatus: PbnOpenDataSourceSyncStatus | null;
  onOpenDatabaseDialog: (targetKey: string) => void;
  onRefreshSourceSyncStatus: () => void;
  legacyUploadSection: ReactNode;
}

export function AdminDatabaseTab({
  canManageAdmin,
  isBusyDatabaseDialog,
  isLoadingSourceSync,
  sourceSyncError,
  sourceSyncStatus,
  onOpenDatabaseDialog,
  onRefreshSourceSyncStatus,
  legacyUploadSection,
}: AdminDatabaseTabProps) {
  return (
    <div className="space-y-6">
      <section className="admin-card card p-6">
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-700/80 pb-4">
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-base font-semibold">Employee Data Source & Pemeliharaan Tabel</h2>
              <span className="rounded-full border border-sky-500/30 bg-sky-500/10 px-2.5 py-0.5 text-[11px] font-medium text-sky-300">
                Live DB
              </span>
            </div>
            <p className="mt-1 text-xs text-slate-400">
              Kelola sinkronisasi tabel referensi pegawai <code>pbncleaner.fetch_pbnopen</code>,{' '}
              <code>dt_employee</code>, dan tabel master lainnya.
            </p>
          </div>

          {canManageAdmin && (
            <div className="flex flex-wrap gap-2.5">
              <button
                type="button"
                onClick={() => onOpenDatabaseDialog('dt_employee')}
                disabled={isBusyDatabaseDialog}
                className="btn-secondary disabled:cursor-not-allowed disabled:opacity-50"
              >
                Sync dt_employee
              </button>
              <button
                type="button"
                onClick={() => onOpenDatabaseDialog('fetch_pbnopen')}
                disabled={isBusyDatabaseDialog}
                className="btn-primary disabled:cursor-not-allowed disabled:opacity-50"
              >
                Database Management
              </button>
            </div>
          )}
        </div>

        <div className="admin-subpanel mt-5 flex flex-wrap items-center justify-between gap-4 rounded-xl border border-slate-700/80 bg-slate-900/50 p-5 text-sm">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              Re-sync Terakhir (fetch_pbnopen)
            </p>
            {isLoadingSourceSync ? (
              <div className="mt-3"><Spinner size="sm" label="Memuat status sumber data…" /></div>
            ) : sourceSyncError ? (
              <p role="alert" className="mt-2 text-rose-300">{sourceSyncError}</p>
            ) : sourceSyncStatus?.last_synced_at ? (
              <div className="mt-2 space-y-1">
                <p className="flex items-center gap-2 text-base font-semibold text-slate-100">
                  <span className="h-2 w-2 rounded-full bg-emerald-400" />
                  {formatSourceSyncDate(sourceSyncStatus.last_synced_at)}
                </p>
                <p className="text-slate-400">
                  Dilakukan oleh:{' '}
                  <span className="font-medium text-slate-200">
                    {sourceSyncStatus.synced_by_name || sourceSyncStatus.synced_by_user}
                  </span>
                  {sourceSyncStatus.synced_by_name && sourceSyncStatus.synced_by_user
                    ? ` (@${sourceSyncStatus.synced_by_user})`
                    : ''}
                </p>
              </div>
            ) : (
              <p className="mt-2 text-slate-400">Belum ada catatan re-sync melalui aplikasi.</p>
            )}
          </div>

          <button
            type="button"
            onClick={onRefreshSourceSyncStatus}
            disabled={isLoadingSourceSync}
            className="btn-secondary text-xs disabled:opacity-50"
          >
            Refresh Status
          </button>
        </div>
      </section>

      {legacyUploadSection}
    </div>
  );
}
