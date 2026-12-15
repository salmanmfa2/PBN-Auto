import type { AdminTab } from '../utils/adminConstants';

interface AdminSidebarNavProps {
  activeTab: AdminTab;
  canManageAdmin: boolean;
  canViewAdminTools: boolean;
  isGodUser: boolean;
  usersCount: number;
  feedbackCount: number;
  modifiedMenuCount: number;
  onSelectTab: (tab: AdminTab) => void;
}

export function AdminSidebarNav({
  activeTab,
  canManageAdmin,
  canViewAdminTools,
  isGodUser,
  usersCount,
  feedbackCount,
  modifiedMenuCount,
  onSelectTab,
}: AdminSidebarNavProps) {
  return (
    <aside className="admin-card card p-3.5 lg:sticky lg:top-24 lg:col-span-3">
      <nav aria-label="Navigasi Admin Console" className="space-y-3 lg:space-y-4">
        <div>
          <p className="hidden px-2.5 text-[11px] font-semibold uppercase tracking-wider text-slate-400 lg:block">
            Operasional
          </p>
          <div className="no-scrollbar mt-1 flex flex-row gap-1.5 overflow-x-auto pb-1 lg:mt-2 lg:flex-col lg:gap-1 lg:overflow-visible lg:pb-0">
            <button
              type="button"
              aria-current={activeTab === 'accounts' ? 'page' : undefined}
              onClick={() => onSelectTab('accounts')}
              className={`flex shrink-0 items-center justify-between gap-2.5 rounded-xl px-3 py-2.5 text-left text-xs font-medium transition sm:text-sm lg:w-full ${
                activeTab === 'accounts'
                  ? 'bg-sky-500 text-white shadow-sm'
                  : 'text-slate-300 hover:bg-slate-800/70 hover:text-slate-100'
              }`}
            >
              <span className="flex items-center gap-2.5">
                <svg aria-hidden="true" className="h-4 w-4 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M17 20h5v-2a4 4 0 00-5-3.87M9 20H4v-2a4 4 0 015-3.87m6-4.13a4 4 0 11-8 0 4 4 0 018 0zm6 2a3 3 0 11-6 0 3 3 0 016 0z" />
                </svg>
                <span>Manajemen Akun</span>
              </span>
              {canManageAdmin && (
                <span className={`rounded-full px-2 py-0.5 text-xs ${activeTab === 'accounts' ? 'bg-white/20 text-white' : 'bg-slate-800 text-slate-300'}`}>
                  {usersCount}
                </span>
              )}
            </button>

            <button
              type="button"
              aria-current={activeTab === 'feedback' ? 'page' : undefined}
              onClick={() => onSelectTab('feedback')}
              className={`flex shrink-0 items-center justify-between gap-2.5 rounded-xl px-3 py-2.5 text-left text-xs font-medium transition sm:text-sm lg:w-full ${
                activeTab === 'feedback'
                  ? 'bg-sky-500 text-white shadow-sm'
                  : 'text-slate-300 hover:bg-slate-800/70 hover:text-slate-100'
              }`}
            >
              <span className="flex items-center gap-2.5">
                <svg aria-hidden="true" className="h-4 w-4 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M8 10h8m-8 4h5m-9 5l3.5-3H19a2 2 0 002-2V6a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2h1v3z" />
                </svg>
                <span>Feedback Pengguna</span>
              </span>
              <span className={`rounded-full px-2 py-0.5 text-xs ${activeTab === 'feedback' ? 'bg-white/20 text-white' : 'bg-slate-800 text-slate-300'}`}>
                {feedbackCount}
              </span>
            </button>
          </div>
        </div>

        {(canViewAdminTools || isGodUser) && (
          <div className="border-t border-slate-800 pt-3 lg:pt-4">
            <p className="hidden px-2.5 text-[11px] font-semibold uppercase tracking-wider text-slate-400 lg:block">
              Sistem & Akses
            </p>
            <div className="no-scrollbar mt-1 flex flex-row gap-1.5 overflow-x-auto pb-1 lg:mt-2 lg:flex-col lg:gap-1 lg:overflow-visible lg:pb-0">
              {canViewAdminTools && (
                <button
                  type="button"
                  aria-current={activeTab === 'database' ? 'page' : undefined}
                  onClick={() => onSelectTab('database')}
                  className={`flex shrink-0 items-center justify-between gap-2.5 rounded-xl px-3 py-2.5 text-left text-xs font-medium transition sm:text-sm lg:w-full ${
                    activeTab === 'database' ? 'bg-sky-500 text-white shadow-sm' : 'text-slate-300 hover:bg-slate-800/70 hover:text-slate-100'
                  }`}
                >
                  <span className="flex items-center gap-2.5">
                    <svg aria-hidden="true" className="h-4 w-4 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <ellipse cx="12" cy="5" rx="8" ry="3" strokeWidth={1.8} />
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M4 5v6c0 1.66 3.58 3 8 3s8-1.34 8-3V5M4 11v6c0 1.66 3.58 3 8 3s8-1.34 8-3v-6" />
                    </svg>
                    <span>Database & Sync</span>
                  </span>
                </button>
              )}
              {canManageAdmin && (
                <button
                  type="button"
                  aria-current={activeTab === 'template-studio' ? 'page' : undefined}
                  onClick={() => onSelectTab('template-studio')}
                  className={`flex shrink-0 items-center justify-between gap-2.5 rounded-xl px-3 py-2.5 text-left text-xs font-medium transition sm:text-sm lg:w-full ${
                    activeTab === 'template-studio' ? 'bg-sky-500 text-white shadow-sm' : 'text-slate-300 hover:bg-slate-800/70 hover:text-slate-100'
                  }`}
                >
                  <span className="flex items-center gap-2.5">
                    <svg aria-hidden="true" className="h-4 w-4 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M7 3h7l4 4v14H7V3zm7 0v5h5M9.5 12h6m-6 4h4" />
                    </svg>
                    <span>Template Studio</span>
                  </span>
                </button>
              )}
              {isGodUser && (
                <button
                  type="button"
                  aria-current={activeTab === 'auth-menu' ? 'page' : undefined}
                  onClick={() => onSelectTab('auth-menu')}
                  className={`flex shrink-0 items-center justify-between gap-2.5 rounded-xl px-3 py-2.5 text-left text-xs font-medium transition sm:text-sm lg:w-full ${
                    activeTab === 'auth-menu' ? 'bg-amber-500 text-slate-950 shadow-sm' : 'text-amber-200/90 hover:bg-amber-500/10 hover:text-amber-200'
                  }`}
                >
                  <span className="flex items-center gap-2.5">
                    <svg aria-hidden="true" className="h-4 w-4 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M12 3l8 3v5c0 5-3.4 8.5-8 10-4.6-1.5-8-5-8-10V6l8-3z" />
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M9 12l2 2 4-4" />
                    </svg>
                    <span>Set Auth Menu</span>
                  </span>
                  {modifiedMenuCount > 0 && (
                    <span className={`rounded-full px-2 py-0.5 text-xs font-semibold ${activeTab === 'auth-menu' ? 'bg-slate-950/20 text-slate-950' : 'bg-amber-500/20 text-amber-300'}`}>
                      {modifiedMenuCount}
                    </span>
                  )}
                </button>
              )}
            </div>
          </div>
        )}
      </nav>

      <div className="admin-subpanel mt-5 rounded-xl border border-slate-800 bg-slate-950/50 p-3 text-xs text-slate-400">
        <p className="font-semibold text-slate-300">Hak Akses Anda</p>
        <p className="mt-1 leading-relaxed">
          {isGodUser
            ? 'Akses penuh ke akun, database, legacy upload, dan kebijakan menu.'
            : canManageAdmin
              ? 'Akses penuh ke manajemen akun, feedback, database, dan legacy upload.'
              : 'Akses terbatas pada pemantauan feedback dan status sinkronisasi.'}
        </p>
      </div>
    </aside>
  );
}
