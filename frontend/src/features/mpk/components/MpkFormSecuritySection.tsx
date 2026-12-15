import { useState } from 'react';
import type { MpkDocumentFields, MpkDocumentRecord } from '../../../types';
import type { FormMode } from '../utils/mpkHelpers';
import { PasswordToggleButton } from './PasswordToggleButton';

interface MpkFormSecuritySectionProps {
  formMode: Exclude<FormMode, 'choice' | 'version'>;
  editingRecord: MpkDocumentRecord | null;
  fields: MpkDocumentFields;
  onChangeFields: (fields: MpkDocumentFields) => void;
}

export function MpkFormSecuritySection({
  formMode,
  editingRecord,
  fields,
  onChangeFields,
}: MpkFormSecuritySectionProps) {
  const [showDocPassword, setShowDocPassword] = useState(false);
  const isPasswordRequired =
    formMode === 'new' || (formMode === 'edit' && !editingRecord?.high_security_encryption);
  const keepPlaceholder =
    formMode === 'edit' && editingRecord?.high_security_encryption;

  return (
    <>
      <label className="mpk-subpanel flex min-h-12 cursor-pointer items-center justify-between gap-3 rounded-xl border border-slate-700 bg-slate-950/50 px-3.5 py-3 text-xs font-semibold uppercase tracking-wider text-slate-300 md:col-span-2">
        <span>
          High Security Encryption
          <span className="mt-0.5 block text-[11px] font-normal normal-case text-slate-400">
            Enkripsi tautan dan lindungi pembukaannya dengan password.
          </span>
        </span>
        <input
          type="checkbox"
          checked={fields.high_security_encryption}
          onChange={(event) => onChangeFields({
            ...fields,
            high_security_encryption: event.target.checked,
            document_password: '',
            document_password_confirm: '',
          })}
          className="size-5 accent-amber-400"
          aria-label="Aktifkan High Security Encryption"
        />
      </label>

      {fields.high_security_encryption && (
        <>
          <label className="text-xs font-semibold uppercase tracking-wider text-slate-400">
            Password Dokumen
            <div className="relative mt-1.5">
              <input
                type={showDocPassword ? 'text' : 'password'}
                autoComplete="new-password"
                required={isPasswordRequired}
                maxLength={4096}
                value={fields.document_password}
                onChange={(event) => onChangeFields({ ...fields, document_password: event.target.value })}
                className="input pr-10 normal-case"
                placeholder={keepPlaceholder ? 'Kosongkan untuk mempertahankan password' : 'Masukkan password'}
              />
              <PasswordToggleButton
                visible={showDocPassword}
                onToggle={() => setShowDocPassword((prev) => !prev)}
              />
            </div>
          </label>

          <label className="text-xs font-semibold uppercase tracking-wider text-slate-400">
            Konfirmasi Password
            <div className="relative mt-1.5">
              <input
                type={showDocPassword ? 'text' : 'password'}
                autoComplete="new-password"
                required={isPasswordRequired}
                maxLength={4096}
                value={fields.document_password_confirm}
                onChange={(event) => onChangeFields({ ...fields, document_password_confirm: event.target.value })}
                className="input pr-10 normal-case"
                placeholder={keepPlaceholder ? 'Kosongkan untuk mempertahankan password' : 'Ulangi password'}
              />
              <PasswordToggleButton
                visible={showDocPassword}
                onToggle={() => setShowDocPassword((prev) => !prev)}
              />
            </div>
          </label>

          <div
            role="note"
            className="md:col-span-2 rounded-xl border border-amber-500/30 bg-amber-500/10 px-3.5 py-3 text-xs leading-relaxed text-amber-200"
          >
            <strong className="font-semibold">Peringatan:</strong> Password disimpan sebagai hash Argon2 dan tautan disimpan terenkripsi. Password tidak dapat ditampilkan kembali atau dipulihkan. Jika lupa password, Admin harus menghapus record dan membuat ulang dokumen.
          </div>
        </>
      )}
    </>
  );
}
