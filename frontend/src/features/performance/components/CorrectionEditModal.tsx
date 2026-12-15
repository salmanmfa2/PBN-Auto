import { createPortal } from 'react-dom';
import { Spinner } from '../../../components/Spinner';
import type { PerformanceRecord } from '../api/performanceTypes';

interface CorrectionEditModalProps {
  target: { record: PerformanceRecord; period: string };
  value: string;
  busy: boolean;
  error: string | null;
  onChangeValue: (value: string) => void;
  onClose: () => void;
  onSubmit: () => void;
}

export function CorrectionEditModal({
  target,
  value,
  busy,
  error,
  onChangeValue,
  onClose,
  onSubmit,
}: CorrectionEditModalProps) {
  return createPortal(
    <div
      className="fixed inset-0 z-[80] flex items-center justify-center bg-slate-950/75 p-4 backdrop-blur-xs"
      onMouseDown={(event) => {
        if (event.currentTarget === event.target && !busy) {
          onClose();
        }
      }}
    >
      <form
        role="dialog"
        aria-modal="true"
        aria-labelledby="correction-edit-title"
        onSubmit={(event) => {
          event.preventDefault();
          onSubmit();
        }}
        className="perf-modal w-full max-w-lg rounded-2xl border border-slate-700 bg-slate-900 p-6 shadow-2xl"
      >
        <div className="flex items-start justify-between gap-4 border-b border-slate-800 pb-4">
          <div>
            <h2 id="correction-edit-title" className="text-lg font-bold text-slate-100">
              Edit Nilai Koreksi
            </h2>
            <p className="mt-1 text-xs text-slate-400">
              {target.record.nama} · <span className="font-mono">NIP {target.record.nip}</span>
              {' · '}{target.period}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={busy}
            aria-label="Tutup editor Nilai Koreksi"
            className="flex size-8 items-center justify-center rounded-xl border border-slate-700 text-slate-400 hover:bg-slate-800 hover:text-slate-100 disabled:opacity-50"
          >
            ×
          </button>
        </div>
        <label className="mt-5 block text-xs font-semibold uppercase tracking-wider text-slate-400">
          Nilai Koreksi
          <input
            type="number"
            min="-5"
            max="5"
            step="any"
            required
            autoFocus
            value={value}
            onChange={(event) => onChangeValue(event.target.value)}
            className="input mt-2 w-full font-mono normal-case"
            aria-describedby="correction-edit-range"
          />
        </label>
        <p id="correction-edit-range" className="mt-2 text-xs text-slate-400">
          Nilai harus antara -5 dan 5, termasuk batasnya. Perubahan akan menghitung ulang NKP Akhir.
        </p>
        {error && (
          <p role="alert" className="mt-3 text-sm text-rose-300">
            {error}
          </p>
        )}
        <div className="mt-6 flex justify-end gap-3 border-t border-slate-800 pt-4">
          <button
            type="button"
            onClick={onClose}
            disabled={busy}
            className="btn-secondary px-4 py-2 disabled:opacity-50"
          >
            Batal
          </button>
          <button
            type="submit"
            disabled={busy}
            className="btn-primary px-4 py-2 disabled:cursor-wait disabled:opacity-50"
          >
            {busy ? <Spinner size="sm" label="Menyimpan…" /> : 'Simpan'}
          </button>
        </div>
      </form>
    </div>,
    document.body,
  );
}
