import type { FormEvent } from 'react';
import type { PelantikanAgendaDetail, PelantikanAgendaFields } from '../../../types';
import { formatDate } from '../utils/pelantikanHelpers';
import { AgendaFieldsForm } from './AgendaFieldsForm';

interface AgendaDetailCardProps {
  agenda: PelantikanAgendaDetail | null;
  fields: PelantikanAgendaFields;
  canEditAgenda: boolean;
  isEditing: boolean;
  isSaving: boolean;
  isDeleting: boolean;
  onStartEdit: () => void;
  onCancelEdit: () => void;
  onDelete: () => void;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
  onChangeField: (key: keyof PelantikanAgendaFields, value: string) => void;
}

export function AgendaDetailCard({
  agenda,
  fields,
  canEditAgenda,
  isEditing,
  isSaving,
  isDeleting,
  onStartEdit,
  onCancelEdit,
  onDelete,
  onSubmit,
  onChangeField,
}: AgendaDetailCardProps) {
  const summaryRows = [
    {
      label: 'Hari dan tanggal pelantikan',
      value: agenda?.tanggal_pelantikan
        ? `${agenda.hari_pelantikan}, ${formatDate(agenda.tanggal_pelantikan)}`
        : '—',
      mono: false,
    },
    {
      label: 'Nomor ND undangan',
      value: agenda?.nd_undangan_pelantikan || '—',
      mono: true,
    },
    {
      label: 'Tanggal ND undangan',
      value: agenda?.tanggal_nd_undangan_pelantikan
        ? formatDate(agenda.tanggal_nd_undangan_pelantikan)
        : '—',
      mono: false,
    },
    {
      label: 'Jam pelantikan',
      value: agenda?.jam_pelantikan ? `${agenda.jam_pelantikan} WIB` : '—',
      mono: true,
    },
    {
      label: 'Dresscode',
      value: agenda?.dresscode || '—',
      mono: false,
    },
    {
      label: 'Level jabatan',
      value: agenda?.level_jabatan || '—',
      mono: false,
    },
  ];

  return (
    <section className="pel-panel rounded-2xl border border-slate-800 bg-slate-900/75 p-5 sm:p-6">
      <div className="mb-5 flex flex-wrap items-start justify-between gap-3 border-b border-slate-800 pb-4">
        <div>
          <h2 className="text-lg font-bold">Detail Agenda</h2>
          <p className="mt-0.5 text-xs text-slate-400">
            Parameter surat dinas, jadwal pelaksanaan, dan ketentuan pakaian pelantikan.
          </p>
        </div>
        <div className="flex items-center gap-2">
          {!isEditing && canEditAgenda && (
            <button
              type="button"
              onClick={onStartEdit}
              aria-label="Edit detail agenda"
              title="Edit detail agenda"
              className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-800/70 px-3 text-xs font-semibold text-slate-200 transition hover:bg-slate-800 hover:text-brand-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-400"
            >
              <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className="size-4">
                <path d="m14 5 5 5M4 20l4.5-1 10.8-10.8a2.1 2.1 0 0 0-3-3L5.5 16 4 20Z" />
              </svg>
              <span>Edit</span>
            </button>
          )}
          {canEditAgenda && (
            <button
              type="button"
              disabled={isDeleting}
              onClick={onDelete}
              aria-label={isDeleting ? 'Menghapus agenda' : 'Hapus agenda'}
              title={isDeleting ? 'Menghapus agenda' : 'Hapus agenda'}
              className="inline-flex size-9 items-center justify-center rounded-xl border border-slate-700 bg-slate-800/70 text-rose-300 transition hover:border-rose-500/50 hover:bg-rose-500/15 hover:text-rose-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-400 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className="size-4">
                <path d="M4 7h16m-10 4v6m4-6v6M6 7l1 14h10l1-14M9 7V4h6v3" />
              </svg>
            </button>
          )}
        </div>
      </div>

      {isEditing ? (
        <form onSubmit={onSubmit}>
          <fieldset disabled={!canEditAgenda || isSaving}>
            <AgendaFieldsForm fields={fields} onChange={onChangeField} />
          </fieldset>
          <div className="mt-5 flex justify-end gap-2 border-t border-slate-800 pt-4">
            <button
              type="button"
              disabled={!canEditAgenda || isSaving}
              onClick={onCancelEdit}
              aria-label="Batalkan edit agenda"
              title="Batalkan edit agenda"
              className="btn-secondary inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold disabled:cursor-not-allowed disabled:opacity-50"
            >
              <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" className="size-4">
                <path d="m6 6 12 12M18 6 6 18" />
              </svg>
              <span>Batal</span>
            </button>
            <button
              type="submit"
              disabled={!canEditAgenda || isSaving}
              aria-label={isSaving ? 'Menyimpan detail agenda' : 'Simpan detail agenda'}
              title={isSaving ? 'Menyimpan detail agenda' : 'Simpan detail agenda'}
              className="btn-primary inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold disabled:cursor-not-allowed disabled:opacity-50"
            >
              {isSaving ? (
                <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" className="size-4 animate-spin">
                  <path d="M12 3v3m0 12v3m9-9h-3M6 12H3m15.36-6.36-2.12 2.12M7.76 16.24l-2.12 2.12m12.72 0-2.12-2.12M7.76 7.76 5.64 5.64" />
                </svg>
              ) : (
                <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className="size-4">
                  <path d="m5 12 4 4L19 6" />
                </svg>
              )}
              <span>{isSaving ? 'Menyimpan…' : 'Simpan perubahan'}</span>
            </button>
          </div>
        </form>
      ) : (
        <dl className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
          {summaryRows.map((detail) => (
            <div
              key={detail.label}
              className="pel-subpanel rounded-xl border border-slate-800/90 bg-slate-950/45 px-4 py-3"
            >
              <dt className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                {detail.label}
              </dt>
              <dd className={`mt-1 text-sm font-medium text-slate-100 ${detail.mono ? 'font-mono' : ''}`}>
                {detail.value}
              </dd>
            </div>
          ))}
        </dl>
      )}
    </section>
  );
}
