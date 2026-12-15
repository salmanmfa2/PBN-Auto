import type { Dispatch, FormEvent, SetStateAction } from 'react';
import { Spinner } from '../../../components/Spinner';
import type { PltPlhEmployeeOption, PltPlhRecordFields } from '../../../types';
import { todayForDateInput } from '../utils/pltPlhHelpers';
import { PltPlhEmployeeCombobox } from './PltPlhEmployeeCombobox';

interface PltPlhFormModalProps {
  isOpen: boolean;
  isSaving: boolean;
  editingRecordId: number | null;
  actionError: string | null;
  fields: PltPlhRecordFields;
  setFields: Dispatch<SetStateAction<PltPlhRecordFields>>;
  employeeSearchQuery: string;
  setEmployeeSearchQuery: (value: string) => void;
  employeeOptions: PltPlhEmployeeOption[];
  isEmployeeSearchActive: boolean;
  setIsEmployeeSearchActive: (value: boolean) => void;
  isSearchingEmployees: boolean;
  employeeSearchError: string | null;
  activeEmployeeIndex: number;
  setActiveEmployeeIndex: Dispatch<SetStateAction<number>>;
  onSelectEmployee: (employee: PltPlhEmployeeOption) => void;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
  onClose: () => void;
}

/** Add/Edit monitoring modal for Plt./Plh. assignments. */
export function PltPlhFormModal({
  isOpen,
  isSaving,
  editingRecordId,
  actionError,
  fields,
  setFields,
  employeeSearchQuery,
  setEmployeeSearchQuery,
  employeeOptions,
  isEmployeeSearchActive,
  setIsEmployeeSearchActive,
  isSearchingEmployees,
  employeeSearchError,
  activeEmployeeIndex,
  setActiveEmployeeIndex,
  onSelectEmployee,
  onSubmit,
  onClose,
}: PltPlhFormModalProps) {
  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-[70] flex items-center justify-center overflow-y-auto bg-slate-950/75 p-4 backdrop-blur-xs"
      role="presentation"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget && !isSaving) onClose();
      }}
    >
      <section
        className="plt-modal my-auto max-h-[92dvh] w-full max-w-3xl overflow-y-auto rounded-2xl border border-slate-700 bg-slate-900 p-4 shadow-2xl sm:p-6"
        role="dialog"
        aria-modal="true"
        aria-labelledby="plt-plh-form-title"
      >
        <div className="mb-5 flex items-start justify-between gap-4 border-b border-slate-800 pb-4">
          <div>
            <h2 id="plt-plh-form-title" className="text-lg font-bold">
              {editingRecordId === null ? 'Tambah Monitoring Plt./Plh.' : 'Edit Monitoring Plt./Plh.'}
            </h2>
            <p className="mt-0.5 text-xs text-slate-400">
              Masa Kerja dan Status 6 bulan dihitung otomatis berdasarkan TMT.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={isSaving}
            aria-label="Tutup form"
            className="flex h-8 w-8 items-center justify-center rounded-xl border border-slate-700 text-slate-400 transition hover:bg-slate-800 hover:text-white focus:outline-none focus:ring-2 focus:ring-brand-400 disabled:opacity-50"
          >
            ×
          </button>
        </div>

        {actionError && (
          <div role="alert" className="mb-4 rounded-xl border border-rose-700/60 bg-rose-900/30 px-4 py-3 text-sm text-rose-200">
            {actionError}
          </div>
        )}

        <form onSubmit={onSubmit} className="grid gap-4 md:grid-cols-2">
          <label className="text-xs font-semibold uppercase tracking-wider text-slate-400">
            Jabatan Kosong
            <input
              required
              maxLength={2000}
              placeholder="Nama jabatan yang dirangkap"
              value={fields.jabatan_kosong}
              onChange={(event) => setFields({ ...fields, jabatan_kosong: event.target.value })}
              className="input mt-1.5 normal-case"
            />
          </label>

          <PltPlhEmployeeCombobox
            fields={fields}
            setFields={setFields}
            employeeSearchQuery={employeeSearchQuery}
            setEmployeeSearchQuery={setEmployeeSearchQuery}
            employeeOptions={employeeOptions}
            isEmployeeSearchActive={isEmployeeSearchActive}
            setIsEmployeeSearchActive={setIsEmployeeSearchActive}
            isSearchingEmployees={isSearchingEmployees}
            employeeSearchError={employeeSearchError}
            activeEmployeeIndex={activeEmployeeIndex}
            setActiveEmployeeIndex={setActiveEmployeeIndex}
            onSelectEmployee={onSelectEmployee}
          />

          <label className="text-xs font-semibold uppercase tracking-wider text-slate-400 md:col-span-2">
            Jabatan Definitif Pengganti
            <span className="mt-0.5 block text-[11px] font-normal normal-case text-slate-400">
              Terisi otomatis dari database saat pejabat dipilih; masih dapat disesuaikan secara manual.
            </span>
            <input
              required
              maxLength={2000}
              value={fields.jabatan_definitif_pengganti}
              onChange={(event) => setFields({ ...fields, jabatan_definitif_pengganti: event.target.value })}
              className="input mt-1.5 normal-case"
            />
          </label>

          <label className="text-xs font-semibold uppercase tracking-wider text-slate-400">
            Nomor Surat
            <input
              required
              maxLength={2000}
              placeholder="Contoh: PRIN-123/PB/2026"
              value={fields.nomor_surat}
              onChange={(event) => setFields({ ...fields, nomor_surat: event.target.value })}
              className="input mt-1.5 normal-case"
            />
          </label>

          <label className="text-xs font-semibold uppercase tracking-wider text-slate-400">
            TMT (Terhitung Mulai Tanggal)
            <input
              required
              type="date"
              max={todayForDateInput()}
              value={fields.tmt}
              onChange={(event) => setFields({ ...fields, tmt: event.target.value })}
              className="input mt-1.5 normal-case"
            />
          </label>

          <div className="mt-2 flex flex-wrap items-center justify-end gap-2.5 border-t border-slate-800 pt-4 md:col-span-2">
            <button type="button" onClick={onClose} disabled={isSaving} className="btn-secondary">
              Batal
            </button>
            <button type="submit" disabled={isSaving} className="btn-primary">
              {isSaving ? <Spinner size="sm" label="Menyimpan…" /> : editingRecordId === null ? 'Tambah Record' : 'Simpan Perubahan'}
            </button>
          </div>
        </form>
      </section>
    </div>
  );
}
