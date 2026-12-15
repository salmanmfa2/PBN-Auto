import { Link } from 'react-router-dom';
import type { AuthUser, PbnOpenDataSourceSyncStatus } from '../../../types';
import { authLevelLabel, formatSourceSyncDate } from '../utils/adminFormatters';

interface AdminHeaderProps {
  currentUser: AuthUser | null;
  canManageAdmin: boolean;
  usersCount: number;
  activeUsersCount: number;
  feedbackCount: number;
  sourceSyncStatus: PbnOpenDataSourceSyncStatus | null;
}

export function AdminHeader({
  currentUser,
  canManageAdmin,
  usersCount,
  activeUsersCount,
  feedbackCount,
  sourceSyncStatus,
}: AdminHeaderProps) {
  return (
    <header className="admin-header rounded-2xl border border-slate-700/80 bg-slate-900/80 p-4 shadow-lg backdrop-blur-sm sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-2 rounded-full border border-sky-500/30 bg-sky-500/10 px-3 py-1 text-xs font-medium text-sky-300">
            <span className="h-1.5 w-1.5 rounded-full bg-sky-400" />
            <span>Administrasi Sistem</span>
          </div>
          <h1 className="mt-2.5 text-2xl font-bold tracking-tight sm:text-3xl">Admin Console</h1>
          <p className="mt-1 text-sm text-slate-400">
            Masuk sebagai <span className="font-medium text-slate-200">{currentUser?.name}</span> ·{' '}
            <span className="text-sky-300">{authLevelLabel(currentUser?.auth_level ?? 1)}</span>
          </p>
        </div>

        <div className="hidden flex-wrap items-center gap-2.5 md:flex">
          <Link to="/" className="btn-secondary rounded-xl">
            ← Kembali ke Menu
          </Link>
        </div>
      </div>

      <div className="mt-6 grid grid-cols-1 gap-3 border-t border-slate-800 pt-5 sm:grid-cols-3">
        <div className="admin-subpanel rounded-xl border border-slate-700/80 bg-slate-950/50 px-4 py-3">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">Akun Terdaftar</p>
          <p className="mt-1 text-xl font-bold text-slate-100">
            {canManageAdmin ? usersCount : '—'}{' '}
            {canManageAdmin && (
              <span className="text-xs font-normal text-emerald-300">({activeUsersCount} aktif)</span>
            )}
          </p>
        </div>

        <div className="admin-subpanel rounded-xl border border-slate-700/80 bg-slate-950/50 px-4 py-3">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">Feedback Masuk</p>
          <p className="mt-1 text-xl font-bold text-slate-100">
            {feedbackCount}{' '}
            <span className="text-xs font-normal text-slate-400">pesan pengguna</span>
          </p>
        </div>

        <div className="admin-subpanel rounded-xl border border-slate-700/80 bg-slate-950/50 px-4 py-3">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">Sync Sumber Pegawai</p>
          <p className="mt-1 truncate text-sm font-medium text-slate-200">
            {sourceSyncStatus?.last_synced_at
              ? formatSourceSyncDate(sourceSyncStatus.last_synced_at)
              : 'Belum ada riwayat sync'}
          </p>
        </div>
      </div>
    </header>
  );
}
