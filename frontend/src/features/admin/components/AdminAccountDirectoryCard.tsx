import { Spinner } from '../../../components/Spinner';
import type { AuthLevel, AuthUser } from '../../../types';
import type { UserRoleFilter, UserStatusFilter } from '../utils/adminConstants';
import { getInitials } from '../utils/adminFormatters';
import { AdminRoleBadge } from './AdminRoleBadge';
import { MobileAccountCardList } from './MobileAdminCards';

interface AdminAccountDirectoryCardProps {
  users: AuthUser[];
  filteredUsers: AuthUser[];
  currentUser: AuthUser | null;
  editingUser: string | null;
  isLoading: boolean;
  isMobile: boolean;
  userSearch: string;
  userRoleFilter: UserRoleFilter;
  userStatusFilter: UserStatusFilter;
  onChangeSearch: (value: string) => void;
  onChangeRoleFilter: (value: UserRoleFilter) => void;
  onChangeStatusFilter: (value: UserStatusFilter) => void;
  onResetFilters: () => void;
  onEdit: (account: AuthUser) => void;
  onRemove: (account: AuthUser) => void;
}

export function AdminAccountDirectoryCard({
  users,
  filteredUsers,
  currentUser,
  editingUser,
  isLoading,
  isMobile,
  userSearch,
  userRoleFilter,
  userStatusFilter,
  onChangeSearch,
  onChangeRoleFilter,
  onChangeStatusFilter,
  onResetFilters,
  onEdit,
  onRemove,
}: AdminAccountDirectoryCardProps) {
  const tableEl = (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[540px] text-left text-sm">
        <thead className="admin-table-head bg-slate-900/70 text-xs uppercase tracking-wider text-slate-400">
          <tr>
            <th className="px-5 py-3">Pengguna</th>
            <th className="px-4 py-3">Peran</th>
            <th className="px-4 py-3">Status</th>
            <th className="px-5 py-3 text-right">Aksi</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-800">
          {filteredUsers.map((account) => {
            const isDisabled =
              account.user === currentUser?.user
              || (account.auth_level === 4 && currentUser?.auth_level !== 4);
            const isBeingEdited = editingUser === account.user;

            return (
              <tr key={account.user} className={`transition-colors ${isBeingEdited ? 'bg-sky-500/10' : 'hover:bg-slate-800/40'}`}>
                <td className="px-5 py-3.5">
                  <div className="flex items-center gap-3">
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-slate-700 bg-slate-800 text-xs font-semibold text-slate-200">
                      {getInitials(account.name, account.user)}
                    </span>
                    <div className="min-w-0">
                      <p className="truncate font-medium text-slate-100">
                        {account.name}{' '}
                        {account.user === currentUser?.user && (
                          <span className="ml-1 rounded bg-slate-800 px-1.5 py-0.5 text-[10px] font-normal text-slate-400">Anda</span>
                        )}
                      </p>
                      <p className="truncate font-mono text-xs text-slate-400">@{account.user}</p>
                    </div>
                  </div>
                </td>
                <td className="px-4 py-3.5"><AdminRoleBadge level={account.auth_level} /></td>
                <td className="px-4 py-3.5">
                  {account.is_active ? (
                    <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-0.5 text-xs font-medium text-emerald-300">
                      <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
                      Aktif
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1.5 rounded-full border border-rose-500/30 bg-rose-500/10 px-2.5 py-0.5 text-xs font-medium text-rose-300">
                      <span className="h-1.5 w-1.5 rounded-full bg-rose-400" />
                      Nonaktif
                    </span>
                  )}
                </td>
                <td className="px-5 py-3.5 text-right">
                  <div className="inline-flex gap-2">
                    <button type="button" onClick={() => onEdit(account)} disabled={isDisabled} className="btn-secondary px-3 py-1.5 text-xs disabled:opacity-40">
                      Edit
                    </button>
                    <button type="button" onClick={() => onRemove(account)} disabled={isDisabled} className="btn-danger px-3 py-1.5 text-xs disabled:opacity-40">
                      Hapus
                    </button>
                  </div>
                </td>
              </tr>
            );
          })}
          {filteredUsers.length === 0 && (
            <tr>
              <td colSpan={4} className="px-5 py-10 text-center text-slate-400">
                Tidak ada akun yang cocok dengan filter saat ini.
              </td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  );

  return (
    <section className="admin-card card overflow-hidden xl:col-span-7">
      <div className="space-y-3 border-b border-slate-700/80 px-5 py-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-semibold">Daftar Akun Pengguna</h2>
            <p className="mt-0.5 text-xs text-slate-400">
              Menampilkan {filteredUsers.length} dari {users.length} akun terdaftar.
            </p>
          </div>
          {(userSearch || userRoleFilter !== 'all' || userStatusFilter !== 'all') && (
            <button type="button" onClick={onResetFilters} className="text-xs font-medium text-sky-400 hover:text-sky-300">
              Reset Filter
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-12">
          <input
            type="search"
            value={userSearch}
            onChange={(event) => onChangeSearch(event.target.value)}
            placeholder="Cari username atau nama..."
            aria-label="Cari username atau nama"
            className="input sm:col-span-6"
          />
          <select
            value={userRoleFilter}
            onChange={(event) =>
              onChangeRoleFilter(
                event.target.value === 'all' ? 'all' : (Number(event.target.value) as AuthLevel),
              )
            }
            aria-label="Filter role akun"
            className="input sm:col-span-3"
          >
            <option value="all">Semua Role</option>
            <option value={1}>1 · User</option>
            <option value={2}>2 · Special</option>
            <option value={3}>3 · Super Admin</option>
            <option value={4}>4 · God User</option>
            <option value={5}>5 · Visitor</option>
          </select>
          <select
            value={userStatusFilter}
            onChange={(event) => onChangeStatusFilter(event.target.value as UserStatusFilter)}
            aria-label="Filter status akun"
            className="input sm:col-span-3"
          >
            <option value="all">Semua Status</option>
            <option value="active">Aktif</option>
            <option value="inactive">Nonaktif</option>
          </select>
        </div>
      </div>

      <div className="overflow-x-auto">
        {isLoading ? (
          <div className="flex justify-center p-10"><Spinner label="Memuat akun…" /></div>
        ) : isMobile ? (
          <MobileAccountCardList
            users={filteredUsers}
            currentUsername={currentUser?.user}
            currentAuthLevel={currentUser?.auth_level}
            editingUsername={editingUser}
            getInitials={getInitials}
            renderRoleBadge={(level) => <AdminRoleBadge level={level} />}
            onEdit={onEdit}
            onDelete={onRemove}
            tableContent={tableEl}
          />
        ) : tableEl}
      </div>
    </section>
  );
}
