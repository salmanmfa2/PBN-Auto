import type { FormEvent } from 'react';
import type { MpkCluster, MpkDocumentFields, MpkDocumentRecord } from '../../../types';
import { MPK_FIXED_CLUSTERS, todayForDateInput, type FormMode } from '../utils/mpkHelpers';
import { MpkFormChoiceView } from './MpkFormChoiceView';
import { MpkFormSecuritySection } from './MpkFormSecuritySection';
import { MpkFormVersionFields } from './MpkFormVersionFields';

interface MpkFormModalProps {
  formMode: FormMode | null;
  editingRecord: MpkDocumentRecord | null;
  fields: MpkDocumentFields;
  onChangeFields: (fields: MpkDocumentFields) => void;
  sourceOptions: MpkDocumentRecord[];
  versionSourceId: number | '';
  onChangeVersionSourceId: (value: number | '') => void;
  versionPassword: string;
  onChangeVersionPassword: (value: string) => void;
  isSaving: boolean;
  onSelectNew: () => void;
  onSelectVersion: () => void;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
  onClose: () => void;
}

export function MpkFormModal({
  formMode,
  editingRecord,
  fields,
  onChangeFields,
  sourceOptions,
  versionSourceId,
  onChangeVersionSourceId,
  versionPassword,
  onChangeVersionPassword,
  isSaving,
  onSelectNew,
  onSelectVersion,
  onSubmit,
  onClose,
}: MpkFormModalProps) {
  if (!formMode) return null;

  return (
    <div
      className="fixed inset-0 z-[70] flex items-center justify-center overflow-y-auto bg-slate-950/75 p-4 backdrop-blur-xs"
      role="presentation"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget && !isSaving) onClose();
      }}
    >
      <section
        className="mpk-modal max-h-[92dvh] w-full max-w-2xl overflow-y-auto rounded-3xl border border-slate-700/80 bg-slate-900 p-5 shadow-2xl ring-1 ring-inset ring-white/10 sm:p-6"
        role="dialog"
        aria-modal="true"
        aria-labelledby="mpk-form-title"
      >
        {formMode === 'choice' ? (
          <MpkFormChoiceView
            onSelectNew={onSelectNew}
            onSelectVersion={onSelectVersion}
            onClose={onClose}
          />
        ) : (
          <>
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 id="mpk-form-title" className="text-lg font-bold">
                  {formMode === 'new'
                    ? 'Dokumen Baru · v1'
                    : formMode === 'version'
                      ? 'Version Control'
                      : `Edit ${editingRecord?.name ?? 'Dokumen'} · ${editingRecord?.version_label ?? ''}`}
                </h2>
                <p className="mt-0.5 text-xs text-slate-400">
                  {formMode === 'new'
                    ? 'Lengkapi metadata dokumen dan tautan OneDrive.'
                    : formMode === 'version'
                      ? 'Tautkan versi baru ke dokumen induk yang sudah terdaftar.'
                      : 'Perbarui detail informasi atau tautan untuk versi ini.'}
                </p>
              </div>
              <button
                type="button"
                onClick={onClose}
                disabled={isSaving}
                aria-label="Tutup form"
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-slate-200 disabled:opacity-50"
              >
                ×
              </button>
            </div>

            <form onSubmit={onSubmit} className="mt-5 grid gap-4 md:grid-cols-2">
              {formMode === 'version' ? (
                <MpkFormVersionFields
                  sourceOptions={sourceOptions}
                  versionSourceId={versionSourceId}
                  onChangeVersionSourceId={onChangeVersionSourceId}
                  versionPassword={versionPassword}
                  onChangeVersionPassword={onChangeVersionPassword}
                />
              ) : (
                <>
                  <label className="text-xs font-semibold uppercase tracking-wider text-slate-400 md:col-span-2">
                    Nama Dokumen
                    <input
                      required
                      maxLength={255}
                      value={fields.name}
                      onChange={(event) => onChangeFields({ ...fields, name: event.target.value })}
                      className="input mt-1.5 normal-case"
                      placeholder="Contoh: Bahan Rapat MPK Periode IV 2026"
                    />
                  </label>
                  <label className="text-xs font-semibold uppercase tracking-wider text-slate-400 md:col-span-2">
                    Deskripsi
                    <textarea
                      rows={3}
                      maxLength={5000}
                      value={fields.description}
                      onChange={(event) => onChangeFields({ ...fields, description: event.target.value })}
                      className="input mt-1.5 resize-y normal-case"
                      placeholder="Ringkasan isi atau catatan penggunaan dokumen..."
                    />
                  </label>
                  <label className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                    Cluster
                    <select
                      required
                      value={fields.cluster}
                      onChange={(event) => onChangeFields({
                        ...fields,
                        cluster: event.target.value as MpkCluster,
                        custom_cluster: event.target.value === 'Other' ? fields.custom_cluster : '',
                      })}
                      className="input mt-1.5 normal-case"
                    >
                      {MPK_FIXED_CLUSTERS.map((cluster) => (
                        <option key={cluster} value={cluster}>{cluster}</option>
                      ))}
                    </select>
                  </label>
                  {fields.cluster === 'Other' && (
                    <label className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                      Nama Cluster Lain
                      <input
                        required
                        maxLength={255}
                        value={fields.custom_cluster}
                        onChange={(event) => onChangeFields({ ...fields, custom_cluster: event.target.value })}
                        className="input mt-1.5 normal-case"
                        placeholder="Masukkan nama cluster..."
                      />
                    </label>
                  )}
                </>
              )}

              <label className={`text-xs font-semibold uppercase tracking-wider text-slate-400 ${formMode === 'version' ? 'md:col-span-2' : ''}`}>
                Link Dokumen
                <input
                  required={
                    formMode === 'new'
                    || formMode === 'version'
                    || !(formMode === 'edit' && fields.high_security_encryption)
                  }
                  maxLength={4096}
                  value={fields.document_url}
                  onChange={(event) => onChangeFields({ ...fields, document_url: event.target.value })}
                  className="input mt-1.5 normal-case"
                  placeholder={
                    formMode === 'edit' && fields.high_security_encryption
                      ? 'Kosongkan untuk mempertahankan tautan saat ini'
                      : 'https://... atau tautan pendek'
                  }
                />
              </label>

              {formMode !== 'version' && (
                <MpkFormSecuritySection
                  formMode={formMode}
                  editingRecord={editingRecord}
                  fields={fields}
                  onChangeFields={onChangeFields}
                />
              )}

              <label className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                Last Updates
                <input
                  required
                  type="date"
                  max={todayForDateInput()}
                  value={fields.last_updated}
                  onChange={(event) => onChangeFields({ ...fields, last_updated: event.target.value })}
                  className="input mt-1.5 normal-case"
                />
              </label>

              <div className="mt-2 flex flex-wrap items-center justify-end gap-2.5 border-t border-slate-800 pt-4 md:col-span-2">
                <button type="button" onClick={onClose} disabled={isSaving} className="btn-secondary">
                  Batal
                </button>
                <button type="submit" disabled={isSaving || (formMode === 'version' && sourceOptions.length === 0)} className="btn-primary">
                  {isSaving
                    ? 'Memproses…'
                    : formMode === 'new'
                      ? 'Tambah Dokumen'
                      : formMode === 'version'
                        ? 'Tambah Versi'
                        : 'Simpan Perubahan'}
                </button>
              </div>
            </form>
          </>
        )}
      </section>
    </div>
  );
}
