import { useState, type ReactNode } from 'react';
import { ResponsiveDataView } from '../../../components/mobile/ResponsiveDataView';
import type { AuthLevel, AuthUser, UserFeedback } from '../../../types';

interface MobileAccountCardListProps {
  users: AuthUser[];
  currentUsername?: string;
  currentAuthLevel?: AuthLevel;
  editingUsername: string | null;
  getInitials: (name: string, username: string) => string;
  renderRoleBadge: (level: AuthLevel) => ReactNode;
  onEdit: (account: AuthUser) => void;
  onDelete: (account: AuthUser) => void;
  tableContent: ReactNode;
}

export function MobileAccountCardList({
  users,
  currentUsername,
  currentAuthLevel,
  editingUsername,
  getInitials,
  renderRoleBadge,
  onEdit,
  onDelete,
  tableContent,
}: MobileAccountCardListProps) {
  const [viewMode, setViewMode] = useState<'cards' | 'table'>('cards');

  return (
    <div className="p-3 sm:p-4">
      <ResponsiveDataView
        mode={viewMode}
        onChangeMode={setViewMode}
        countLabel={`${users.length} akun`}
        cardContent={
          users.length === 0 ? (
            <p className="py-8 text-center text-xs text-slate-400">
              Tidak ada akun yang cocok dengan filter saat ini.
            </p>
          ) : (
            <div className="space-y-2.5">
              {users.map((account) => {
                const isDisabled = account.user === currentUsername || (account.auth_level === 4 && currentAuthLevel !== 4);
                const isBeingEdited = editingUsername === account.user;

                return (
                  <article
                    key={account.user}
                    className={`mobile-card space-y-2.5 rounded-2xl border p-3.5 text-xs ${
                      isBeingEdited ? 'border-sky-500/50 bg-sky-500/10' : 'border-slate-800 bg-slate-950/65'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex min-w-0 items-center gap-2.5">
                        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-slate-700 bg-slate-800 text-xs font-semibold text-slate-200">
                          {getInitials(account.name, account.user)}
                        </span>
                        <div className="min-w-0">
                          <p className="truncate font-bold text-slate-100">
                            {account.name}{' '}
                            {account.user === currentUsername && (
                              <span className="ml-1 rounded bg-slate-800 px-1.5 py-0.5 text-[10px] font-normal text-slate-400">
                                Anda
                              </span>
                            )}
                          </p>
                          <p className="truncate font-mono text-[11px] text-slate-400">@{account.user}</p>
                        </div>
                      </div>

                      {account.is_active ? (
                        <span className="shrink-0 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2 py-0.5 text-[10px] font-medium text-emerald-300">
                          Aktif
                        </span>
                      ) : (
                        <span className="shrink-0 rounded-full border border-rose-500/30 bg-rose-500/10 px-2 py-0.5 text-[10px] font-medium text-rose-300">
                          Nonaktif
                        </span>
                      )}
                    </div>

                    <div className="flex items-center justify-between gap-2 border-t border-slate-800/70 pt-2">
                      <div>{renderRoleBadge(account.auth_level)}</div>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => onEdit(account)}
                          disabled={isDisabled}
                          className="btn-secondary min-h-[36px] px-3 text-[11px] disabled:opacity-40"
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => onDelete(account)}
                          disabled={isDisabled}
                          className="btn-danger min-h-[36px] px-3 text-[11px] disabled:opacity-40"
                        >
                          Hapus
                        </button>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )
        }
        tableContent={tableContent}
      />
    </div>
  );
}

interface MobileFeedbackCardListProps {
  items: UserFeedback[];
  totalCount: number;
  isBusy: boolean;
  deletingFeedbackId: number | null;
  formatDate: (value: string) => string;
  onDelete: (item: UserFeedback) => void;
  tableContent: ReactNode;
}

export function MobileFeedbackCardList({
  items,
  totalCount,
  isBusy,
  deletingFeedbackId,
  formatDate,
  onDelete,
  tableContent,
}: MobileFeedbackCardListProps) {
  const [viewMode, setViewMode] = useState<'cards' | 'table'>('cards');

  return (
    <div className="p-3 sm:p-4">
      <ResponsiveDataView
        mode={viewMode}
        onChangeMode={setViewMode}
        countLabel={`${items.length} masukan`}
        cardContent={
          items.length === 0 ? (
            <p className="py-8 text-center text-xs text-slate-400">
              {totalCount === 0
                ? 'Belum ada feedback pengguna.'
                : 'Tidak ada feedback yang cocok dengan filter saat ini.'}
            </p>
          ) : (
            <div className="space-y-2.5">
              {items.map((item) => (
                <article
                  key={item.id}
                  className="mobile-card space-y-2 rounded-2xl border border-slate-800 bg-slate-950/65 p-3.5 text-xs"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex rounded-md border border-sky-500/30 bg-sky-500/10 px-2 py-0.5 text-[11px] font-medium text-sky-300">
                      {item.menu}
                    </span>
                    <span className="text-[11px] text-slate-400">{formatDate(item.created_at)}</span>
                  </div>
                  <p className="whitespace-pre-wrap break-words leading-relaxed text-slate-200">{item.feedback}</p>
                  <div className="flex items-center justify-between gap-2 border-t border-slate-800/70 pt-2">
                    <span className="text-[11px] font-medium text-slate-400">
                      Oleh: <span className="text-slate-200">{item.submitted_by ?? 'Akun dihapus'}</span>
                    </span>
                    <button
                      type="button"
                      onClick={() => onDelete(item)}
                      disabled={isBusy || deletingFeedbackId !== null}
                      className="btn-danger min-h-[36px] px-3 text-[11px] disabled:opacity-50"
                    >
                      {deletingFeedbackId === item.id ? 'Menghapus…' : 'Hapus'}
                    </button>
                  </div>
                </article>
              ))}
            </div>
          )
        }
        tableContent={tableContent}
      />
    </div>
  );
}
