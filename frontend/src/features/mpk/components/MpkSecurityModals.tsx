import { useState, type FormEvent, type ReactNode } from 'react';
import type { MpkDocumentRecord } from '../../../types';
import {
  getPendingActionTitle,
  getSecureMutationTitle,
  type PendingAction,
  type SecureMutationState,
} from '../utils/mpkHelpers';
import { PasswordToggleButton } from './PasswordToggleButton';

interface PasswordPromptModalProps {
  titleId: string;
  title: string;
  description: ReactNode;
  error: string | null;
  password: string;
  onChangePassword: (value: string) => void;
  submitLabel: string;
  submitClassName: string;
  isSaving: boolean;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
  onClose: () => void;
}

function PasswordPromptModal({
  titleId,
  title,
  description,
  error,
  password,
  onChangePassword,
  submitLabel,
  submitClassName,
  isSaving,
  onSubmit,
  onClose,
}: PasswordPromptModalProps) {
  const [showPassword, setShowPassword] = useState(false);

  return (
    <div
      className="fixed inset-0 z-[75] flex items-center justify-center bg-slate-950/75 p-4 backdrop-blur-xs"
      role="presentation"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget && !isSaving) onClose();
      }}
    >
      <section
        className="mpk-modal w-full max-w-md rounded-3xl border border-amber-500/35 bg-slate-900 p-6 shadow-2xl ring-1 ring-inset ring-white/10"
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
      >
        <h2 id={titleId} className="text-lg font-bold">{title}</h2>
        <p className="mt-2 text-sm text-slate-400">{description}</p>
        {error && (
          <div role="alert" className="mt-3 rounded-xl border border-rose-700/60 bg-rose-900/30 px-3.5 py-2.5 text-sm text-rose-200">
            {error}
          </div>
        )}
        <form onSubmit={onSubmit} className="mt-4">
          <label className="text-xs font-semibold uppercase tracking-wider text-slate-400">
            Password Dokumen
            <div className="relative mt-1.5">
              <input
                type={showPassword ? 'text' : 'password'}
                required
                autoComplete="current-password"
                value={password}
                onChange={(event) => onChangePassword(event.target.value)}
                className="input pr-10 normal-case"
                autoFocus
              />
              <PasswordToggleButton
                visible={showPassword}
                onToggle={() => setShowPassword((prev) => !prev)}
              />
            </div>
          </label>
          <div className="mt-5 flex justify-end gap-2.5">
            <button type="button" disabled={isSaving} onClick={onClose} className="btn-secondary">
              Batal
            </button>
            <button type="submit" disabled={isSaving} className={submitClassName}>
              {isSaving ? 'Memverifikasi…' : submitLabel}
            </button>
          </div>
        </form>
      </section>
    </div>
  );
}

interface MpkSecurityModalsProps {
  secureOpenRecord: MpkDocumentRecord | null;
  secureOpenPassword: string;
  onChangeSecureOpenPassword: (value: string) => void;
  secureOpenError: string | null;
  onSubmitSecureOpen: (event: FormEvent<HTMLFormElement>) => void;
  onCloseSecureOpen: () => void;
  secureMutation: SecureMutationState | null;
  secureMutationPassword: string;
  onChangeSecureMutationPassword: (value: string) => void;
  secureMutationError: string | null;
  onExecuteSecureMutation: (event: FormEvent<HTMLFormElement>) => void;
  onCloseSecureMutation: () => void;
  pendingAction: PendingAction;
  onRunPendingAction: (event: FormEvent<HTMLFormElement>) => void;
  onClosePendingAction: () => void;
  isSaving: boolean;
}

export function MpkSecurityModals({
  secureOpenRecord,
  secureOpenPassword,
  onChangeSecureOpenPassword,
  secureOpenError,
  onSubmitSecureOpen,
  onCloseSecureOpen,
  secureMutation,
  secureMutationPassword,
  onChangeSecureMutationPassword,
  secureMutationError,
  onExecuteSecureMutation,
  onCloseSecureMutation,
  pendingAction,
  onRunPendingAction,
  onClosePendingAction,
  isSaving,
}: MpkSecurityModalsProps) {
  const secureMutationPrimary =
    secureMutation?.kind === 'restore'
    || secureMutation?.kind === 'edit'
    || secureMutation?.kind === 'refresh';

  return (
    <>
      {secureOpenRecord && (
        <PasswordPromptModal
          titleId="mpk-secure-open-title"
          title="Buka Dokumen Terenkripsi"
          description={
            <>
              Masukkan password untuk membuka{' '}
              <span className="font-semibold text-slate-200">{secureOpenRecord.name}</span>.
            </>
          }
          error={secureOpenError}
          password={secureOpenPassword}
          onChangePassword={onChangeSecureOpenPassword}
          submitLabel="Buka Dokumen"
          submitClassName="btn-primary"
          isSaving={isSaving}
          onSubmit={onSubmitSecureOpen}
          onClose={onCloseSecureOpen}
        />
      )}

      {secureMutation && (
        <PasswordPromptModal
          titleId="mpk-secure-mutation-title"
          title={getSecureMutationTitle(secureMutation.kind)}
          description={
            <>
              Masukkan password saat ini untuk melanjutkan aksi pada{' '}
              <span className="font-semibold text-slate-200">{secureMutation.record.name}</span>{' '}
              <span className="font-mono text-sky-300">{secureMutation.record.version_label}</span>.
            </>
          }
          error={secureMutationError}
          password={secureMutationPassword}
          onChangePassword={onChangeSecureMutationPassword}
          submitLabel="Konfirmasi"
          submitClassName={secureMutationPrimary ? 'btn-primary' : 'btn-danger'}
          isSaving={isSaving}
          onSubmit={onExecuteSecureMutation}
          onClose={onCloseSecureMutation}
        />
      )}

      {pendingAction && (
        <div
          className="fixed inset-0 z-[75] flex items-center justify-center bg-slate-950/75 p-4 backdrop-blur-xs"
          role="presentation"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget && !isSaving) onClosePendingAction();
          }}
        >
          <section
            className="mpk-modal w-full max-w-md rounded-3xl border border-slate-700/80 bg-slate-900 p-6 shadow-2xl ring-1 ring-inset ring-white/10"
            role="dialog"
            aria-modal="true"
            aria-labelledby="mpk-confirm-title"
          >
            <h2 id="mpk-confirm-title" className="text-lg font-bold">
              {getPendingActionTitle(pendingAction.kind)}
            </h2>
            <p className="mpk-subpanel mt-3 rounded-2xl border border-slate-800 bg-slate-950/50 p-3.5 text-sm text-slate-300">
              <span className="font-semibold text-slate-100">{pendingAction.record.name}</span>
              <span className="mt-1 block text-xs text-slate-400">
                {pendingAction.record.version_label} · {pendingAction.record.cluster_display}
              </span>
            </p>
            <form onSubmit={onRunPendingAction} className="mt-5 flex justify-end gap-2.5">
              <button type="button" onClick={onClosePendingAction} disabled={isSaving} className="btn-secondary">
                Batal
              </button>
              <button
                type="submit"
                disabled={isSaving}
                className={pendingAction.kind === 'restore' ? 'btn-primary' : 'btn-danger'}
              >
                {isSaving ? 'Memproses…' : 'Konfirmasi'}
              </button>
            </form>
          </section>
        </div>
      )}
    </>
  );
}
