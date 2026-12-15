import type { FormEvent } from 'react';
import type {
  CandidatePreparationCandidate,
  CandidatePreparationCandidateUpdatePayload,
} from '../../../types';
import { CANDIDATE_STAGE_FIELDS } from '../utils/candidateHelpers';

interface CandidateEditModalProps {
  candidate: CandidatePreparationCandidate | null;
  draft: CandidatePreparationCandidateUpdatePayload | null;
  isSaving: boolean;
  onChangeDraft: (
    updater: (
      current: CandidatePreparationCandidateUpdatePayload | null,
    ) => CandidatePreparationCandidateUpdatePayload | null,
  ) => void;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
  onClose: () => void;
}

export function CandidateEditModal({
  candidate,
  draft,
  isSaving,
  onChangeDraft,
  onSubmit,
  onClose,
}: CandidateEditModalProps) {
  if (!candidate || !draft) return null;

  return (
    <div
      className="fixed inset-0 z-[70] flex items-center justify-center bg-slate-950/75 p-4 backdrop-blur-xs"
      role="presentation"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget && !isSaving) onClose();
      }}
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="candidate-edit-modal-title"
        className="max-h-[92dvh] w-full max-w-4xl overflow-y-auto rounded-2xl border border-surface-700 bg-surface-900 p-4 shadow-2xl sm:p-6"
      >
        <div className="flex items-start justify-between gap-3 border-b border-surface-800 pb-4">
          <div>
            <h2 id="candidate-edit-modal-title" className="text-lg font-semibold text-slate-100">
              Tahap Data & Pertimbangan Kandidat
            </h2>
            <p className="mt-1 text-sm font-medium text-sky-300">
              {draft.nama || `Pegawai ${candidate.employee_id}`}
            </p>
            <p className="text-xs text-slate-400">
              Perubahan tersimpan untuk workspace ini. Ekspor menggunakan nilai yang ditahapkan, bukan pencarian database ulang.
            </p>
          </div>
          <button
            type="button"
            disabled={isSaving}
            onClick={onClose}
            aria-label="Tutup dialog data kandidat"
            className="rounded-lg p-1.5 text-slate-400 hover:bg-surface-800 hover:text-slate-200"
          >
            ✕
          </button>
        </div>

        <form className="mt-4 space-y-4" onSubmit={onSubmit}>
          <div className="grid gap-3 sm:grid-cols-2">
            {CANDIDATE_STAGE_FIELDS.map(([field, label]) => (
              <label key={field} className="block text-sm font-medium text-slate-300">
                {label}
                <input
                  value={draft[field] ?? ''}
                  disabled={isSaving}
                  maxLength={field === 'nip' || field === 'tmt_jabatan' || field === 'tanggal_lahir' ? 32 : 2000}
                  onChange={(event) => onChangeDraft((current) => (
                    current ? { ...current, [field]: event.target.value } : current
                  ))}
                  className="mt-1.5 w-full rounded-xl border border-surface-700 bg-surface-950 px-3 py-2 text-sm text-slate-100 focus:border-brand-500 focus:outline-none"
                />
              </label>
            ))}
          </div>

          <label className="block text-sm font-medium text-slate-300">
            Riwayat Jabatan (maks. 3 baris)
            <textarea
              value={draft.riwayat_jabatan}
              disabled={isSaving}
              maxLength={20000}
              rows={5}
              onChange={(event) => onChangeDraft((current) => (
                current ? { ...current, riwayat_jabatan: event.target.value } : current
              ))}
              className="mt-1.5 w-full resize-y rounded-xl border border-surface-700 bg-surface-950 px-3.5 py-2.5 text-sm leading-relaxed text-slate-100 focus:border-brand-500 focus:outline-none"
            />
          </label>

          <div>
            <div className="mb-1.5 flex items-center justify-between">
              <label htmlFor="modal-consideration-textarea" className="text-sm font-medium text-slate-300">
                Catatan Pertimbangan
              </label>
              <span className="text-xs text-slate-500">
                {draft.consideration.length} / 5000
              </span>
            </div>
            <textarea
              id="modal-consideration-textarea"
              maxLength={5000}
              rows={5}
              value={draft.consideration}
              disabled={isSaving}
              onChange={(event) => onChangeDraft((current) => (
                current ? { ...current, consideration: event.target.value } : current
              ))}
              className="w-full resize-y rounded-xl border border-surface-700 bg-surface-950 px-3.5 py-2.5 text-sm leading-relaxed text-slate-100 placeholder:text-slate-600 focus:border-brand-500 focus:outline-none"
            />
          </div>

          <div className="flex justify-end gap-2.5 border-t border-surface-800 pt-4">
            <button
              type="button"
              disabled={isSaving}
              onClick={onClose}
              className="rounded-xl border border-surface-700 px-4 py-2 text-sm text-slate-300 hover:bg-surface-800"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={isSaving}
              className="btn-primary rounded-xl px-4 py-2 text-sm font-semibold disabled:opacity-50"
            >
              {isSaving ? 'Menyimpan…' : 'Simpan Tahap Kandidat'}
            </button>
          </div>
        </form>
      </section>
    </div>
  );
}
