import type { FormEvent } from 'react';
import type { PelantikanAgendaFields } from '../../../types';
import { AgendaFieldsForm } from './AgendaFieldsForm';

interface CreateAgendaModalProps {
  isOpen: boolean;
  fields: PelantikanAgendaFields;
  canEditAgenda: boolean;
  isSaving: boolean;
  error: string | null;
  onClose: () => void;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
  onChangeField: (key: keyof PelantikanAgendaFields, value: string) => void;
}

export function CreateAgendaModal({
  isOpen,
  fields,
  canEditAgenda,
  isSaving,
  error,
  onClose,
  onSubmit,
  onChangeField,
}: CreateAgendaModalProps) {
  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-[60] flex items-center justify-center overflow-y-auto bg-slate-950/75 p-4 backdrop-blur-xs"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="create-agenda-title"
        className="pel-modal my-auto w-full max-w-2xl rounded-2xl border border-slate-700 bg-slate-900 p-5 shadow-2xl sm:p-6"
      >
        <div className="flex items-start justify-between gap-4 border-b border-slate-800 pb-4">
          <div>
            <h2 id="create-agenda-title" className="text-lg font-bold">Buat Agenda Pelantikan</h2>
            <p className="mt-1 text-xs text-slate-400">
              Isi detail surat dinas dan jadwal pelaksanaan sebelum mengunggah workbook Excel.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup formulir agenda"
            className="flex size-8 items-center justify-center rounded-xl border border-slate-700 text-slate-400 transition hover:bg-slate-800 hover:text-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-400"
          >
            <span aria-hidden="true">×</span>
          </button>
        </div>

        <form className="mt-5" onSubmit={onSubmit}>
          {error && (
            <div role="alert" className="mb-4 rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-sm text-rose-200">
              {error}
            </div>
          )}
          <fieldset disabled={!canEditAgenda || isSaving}>
            <AgendaFieldsForm fields={fields} onChange={onChangeField} autoFocus />
          </fieldset>
          <div className="mt-6 flex justify-end gap-3 border-t border-slate-800 pt-4">
            <button type="button" onClick={onClose} className="btn-secondary">
              Batal
            </button>
            <button type="submit" disabled={!canEditAgenda || isSaving} className="btn-primary">
              {isSaving ? 'Menyimpan…' : 'Buat agenda'}
            </button>
          </div>
        </form>
      </section>
    </div>
  );
}
