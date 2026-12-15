import type { DatasetPreview } from '../../../types';
import { MutationPreviewTable } from './MutationPreviewTable';

interface MutationPreviewModalProps {
  isOpen: boolean;
  rawPreview: DatasetPreview | null;
  cleanedPreview: DatasetPreview | null;
  cleaningMode: string;
  onClose: () => void;
}

/** Side-by-side modal comparing raw uploaded data against auto-cleaned output. */
export function MutationPreviewModal({
  isOpen,
  rawPreview,
  cleanedPreview,
  cleaningMode,
  onClose,
}: MutationPreviewModalProps) {
  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-[80] flex items-center justify-center bg-slate-950/80 p-3 sm:p-6"
      role="presentation"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <section
        className="flex max-h-[90vh] w-full max-w-[1728px] flex-col overflow-hidden rounded-2xl border border-surface-700 bg-surface-950 shadow-2xl"
        role="dialog"
        aria-modal="true"
        aria-labelledby="mutation-preview-title"
      >
        <header className="flex items-center justify-between border-b border-surface-700 px-4 py-3 sm:px-6">
          <h2 id="mutation-preview-title" className="text-base font-semibold text-slate-100">
            Preview data awal & cleaned
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-surface-700 px-3 py-2 text-sm text-slate-300 hover:bg-surface-800"
          >
            Tutup
          </button>
        </header>
        <div className="grid flex-1 grid-cols-1 gap-4 overflow-auto p-4 xl:grid-cols-2 sm:p-6">
          <MutationPreviewTable
            title="Preview data awal"
            preview={rawPreview}
            emptyMessage="Belum ada data awal."
          />
          <MutationPreviewTable
            title={`Preview cleaned · ${cleaningMode}`}
            preview={cleanedPreview}
            emptyMessage="Menunggu proses cleaning selesai."
          />
        </div>
      </section>
    </div>
  );
}
