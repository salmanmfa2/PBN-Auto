import type { ReactNode } from 'react';

interface DataManagementModalProps {
  onClose: () => void;
  children: ReactNode;
}

export function DataManagementModal({
  onClose,
  children,
}: DataManagementModalProps) {
  return (
    <div
      className="fixed inset-0 z-[70] flex items-center justify-center overflow-y-auto bg-slate-950/75 p-4 backdrop-blur-xs"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="performance-data-management-title"
        className="perf-modal my-auto w-full max-w-5xl rounded-2xl border border-slate-700 bg-slate-900 p-5 shadow-2xl sm:p-6"
      >
        <header className="mb-5 flex items-start justify-between gap-4 border-b border-slate-800 pb-4">
          <div>
            <h2 id="performance-data-management-title" className="text-lg font-bold">
              Kelola Dataset Kinerja
            </h2>
            <p className="mt-1 text-xs text-slate-400">
              Unggah dataset triwulan baru atau sinkronkan nilai koreksi dari database EPRIDE.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup pengelolaan dataset"
            title="Tutup"
            className="flex size-9 items-center justify-center rounded-xl border border-slate-700 bg-slate-800 text-slate-300 transition hover:bg-slate-700 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400"
          >
            ×
          </button>
        </header>

        <div className="grid max-h-[75vh] gap-5 overflow-y-auto pr-1 lg:grid-cols-2">
          {children}
        </div>
      </section>
    </div>
  );
}
