import { Spinner } from '../../../components/Spinner';
import type { UserFeedback } from '../../../types';
import { formatFeedbackDate } from '../utils/adminFormatters';
import { MobileFeedbackCardList } from './MobileAdminCards';

interface AdminFeedbackTabProps {
  feedbackItems: UserFeedback[];
  filteredFeedback: UserFeedback[];
  feedbackMenuOptions: Array<[string, number]>;
  feedbackSearch: string;
  feedbackMenuFilter: string;
  isLoadingFeedback: boolean;
  isClearingFeedback: boolean;
  deletingFeedbackId: number | null;
  isMobile: boolean;
  onChangeSearch: (value: string) => void;
  onChangeMenuFilter: (value: string) => void;
  onResetFilters: () => void;
  onRemoveFeedback: (item: UserFeedback) => void;
  onClearFeedback: () => void;
}

export function AdminFeedbackTab({
  feedbackItems,
  filteredFeedback,
  feedbackMenuOptions,
  feedbackSearch,
  feedbackMenuFilter,
  isLoadingFeedback,
  isClearingFeedback,
  deletingFeedbackId,
  isMobile,
  onChangeSearch,
  onChangeMenuFilter,
  onResetFilters,
  onRemoveFeedback,
  onClearFeedback,
}: AdminFeedbackTabProps) {
  const tableEl = (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[720px] text-left text-sm">
        <thead className="admin-table-head bg-slate-900/70 text-xs uppercase tracking-wider text-slate-400">
          <tr>
            <th className="px-5 py-3">Dikirim</th>
            <th className="px-4 py-3">Pengguna</th>
            <th className="px-4 py-3">Menu</th>
            <th className="px-4 py-3">Feedback</th>
            <th className="px-5 py-3 text-right">Aksi</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-800">
          {filteredFeedback.map((item) => (
            <tr key={item.id} className="transition-colors hover:bg-slate-800/40">
              <td className="whitespace-nowrap px-5 py-3.5 text-xs text-slate-400">
                {formatFeedbackDate(item.created_at)}
              </td>
              <td className="px-4 py-3.5 font-medium text-slate-200">
                {item.submitted_by ?? <span className="italic text-slate-500">Akun dihapus</span>}
              </td>
              <td className="px-4 py-3.5">
                <span className="inline-flex rounded-md border border-sky-500/30 bg-sky-500/10 px-2 py-0.5 text-xs font-medium text-sky-300">
                  {item.menu}
                </span>
              </td>
              <td className="max-w-md whitespace-pre-wrap break-words px-4 py-3.5 text-slate-200">
                {item.feedback}
              </td>
              <td className="px-5 py-3.5 text-right">
                <button
                  type="button"
                  onClick={() => onRemoveFeedback(item)}
                  disabled={isClearingFeedback || deletingFeedbackId !== null}
                  className="btn-danger px-3 py-1.5 text-xs disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {deletingFeedbackId === item.id ? 'Menghapus…' : 'Hapus'}
                </button>
              </td>
            </tr>
          ))}
          {filteredFeedback.length === 0 && (
            <tr>
              <td colSpan={5} className="px-5 py-10 text-center text-slate-400">
                {feedbackItems.length === 0
                  ? 'Belum ada feedback pengguna.'
                  : 'Tidak ada feedback yang cocok dengan filter saat ini.'}
              </td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  );

  return (
    <section className="admin-card card overflow-hidden">
      <div className="space-y-3 border-b border-slate-700/80 px-5 py-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="text-base font-semibold">Feedback Pengguna</h2>
            <p className="mt-0.5 text-xs text-slate-400">
              Menampilkan {filteredFeedback.length} dari {feedbackItems.length} masukan pengguna.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {(feedbackSearch || feedbackMenuFilter !== 'all') && (
              <button type="button" onClick={onResetFilters} className="btn-secondary text-xs">
                Reset Filter
              </button>
            )}
            <button
              type="button"
              onClick={onClearFeedback}
              disabled={!feedbackItems.length || isLoadingFeedback || isClearingFeedback || deletingFeedbackId !== null}
              className="btn-danger text-xs disabled:cursor-not-allowed disabled:opacity-50"
            >
              {isClearingFeedback ? <Spinner size="sm" label="Menghapus…" /> : 'Hapus Semua Feedback'}
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-12">
          <input
            type="search"
            value={feedbackSearch}
            onChange={(event) => onChangeSearch(event.target.value)}
            placeholder="Cari isi feedback atau pengirim..."
            aria-label="Cari isi feedback atau pengirim"
            className="input sm:col-span-7"
          />
          <select
            value={feedbackMenuFilter}
            onChange={(event) => onChangeMenuFilter(event.target.value)}
            aria-label="Filter berdasarkan menu"
            className="input sm:col-span-5"
          >
            <option value="all">Semua Menu ({feedbackItems.length})</option>
            {feedbackMenuOptions.map(([menu, count]) => (
              <option key={menu} value={menu}>{menu} ({count})</option>
            ))}
          </select>
        </div>
      </div>

      {isLoadingFeedback ? (
        <div className="flex justify-center p-10"><Spinner label="Memuat feedback…" /></div>
      ) : isMobile ? (
        <MobileFeedbackCardList
          items={filteredFeedback}
          totalCount={feedbackItems.length}
          isBusy={isClearingFeedback}
          deletingFeedbackId={deletingFeedbackId}
          formatDate={formatFeedbackDate}
          onDelete={onRemoveFeedback}
          tableContent={tableEl}
        />
      ) : tableEl}
    </section>
  );
}
