import type { FormEvent } from 'react';
import { Spinner } from '../../../components/Spinner';
import type { AssignableAuthLevel } from '../../../types';
import type { UserForm } from '../utils/adminConstants';

interface AdminAccountFormCardProps {
  isGodUser: boolean;
  editingUser: string | null;
  form: UserForm;
  showPassword: boolean;
  isSaving: boolean;
  onChangeForm: (updater: (current: UserForm) => UserForm) => void;
  onToggleShowPassword: () => void;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
  onResetForm: () => void;
}

export function AdminAccountFormCard({
  isGodUser,
  editingUser,
  form,
  showPassword,
  isSaving,
  onChangeForm,
  onToggleShowPassword,
  onSubmit,
  onResetForm,
}: AdminAccountFormCardProps) {
  return (
    <section className="admin-card card h-fit p-5 xl:col-span-5">
      <div className="flex items-start justify-between gap-2 border-b border-slate-700/80 pb-3.5">
        <div>
          <h2 className="text-base font-semibold">
            {editingUser ? `Edit Akun: @${editingUser}` : 'Tambah Akun Baru'}
          </h2>
          <p className="mt-1 text-xs text-slate-400">
            Level 1 User · Level 2 Special · Level 3 Super Admin{isGodUser ? ' · Level 4 God' : ''} · Level 5 Visitor.
          </p>
        </div>
        {editingUser && (
          <span className="rounded-full border border-sky-500/40 bg-sky-500/15 px-2.5 py-0.5 text-[11px] font-medium text-sky-300">
            Mode Edit
          </span>
        )}
      </div>

      <form onSubmit={onSubmit} className="mt-4 space-y-4">
        {!editingUser && (
          <label className="block text-xs font-medium uppercase tracking-wider text-slate-400">
            Username
            <input
              required
              minLength={3}
              maxLength={80}
              pattern="[^\s]+"
              title="Username tidak boleh mengandung spasi"
              placeholder="contoh: budi.santoso"
              value={form.user}
              onChange={(event) => onChangeForm((value) => ({ ...value, user: event.target.value }))}
              className="input mt-1.5 normal-case"
            />
          </label>
        )}

        <label className="block text-xs font-medium uppercase tracking-wider text-slate-400">
          Nama Lengkap
          <input
            required
            maxLength={200}
            placeholder="Nama tampilan pengguna"
            value={form.name}
            onChange={(event) => onChangeForm((value) => ({ ...value, name: event.target.value }))}
            className="input mt-1.5 normal-case"
          />
        </label>

        <label className="block text-xs font-medium uppercase tracking-wider text-slate-400">
          Auth Level
          <select
            value={form.auth_level}
            onChange={(event) =>
              onChangeForm((value) => ({
                ...value,
                auth_level: Number(event.target.value) as AssignableAuthLevel,
              }))
            }
            className="input mt-1.5 normal-case"
          >
            <option value={1}>1 · User</option>
            <option value={2}>2 · Special User</option>
            <option value={3}>3 · Super Admin</option>
            {isGodUser && <option value={4}>4 · God User</option>}
            <option value={5}>5 · Visitor</option>
          </select>
        </label>

        <div className="block text-xs font-medium uppercase tracking-wider text-slate-400">
          <label htmlFor="admin-user-password">
            {editingUser ? 'Password Baru (Opsional)' : 'Password'}
          </label>
          <div className="relative mt-1.5">
            <input
              id="admin-user-password"
              required={!editingUser}
              minLength={4}
              maxLength={255}
              type={showPassword ? 'text' : 'password'}
              autoComplete="new-password"
              placeholder={editingUser ? 'Kosongkan jika tidak diubah' : 'Minimal 4 karakter'}
              value={form.password}
              onChange={(event) => onChangeForm((value) => ({ ...value, password: event.target.value }))}
              className="input pr-16 normal-case"
            />
            <button
              type="button"
              onClick={onToggleShowPassword}
              className="absolute inset-y-0 right-2.5 my-auto h-7 rounded px-2 text-[11px] font-medium text-slate-400 hover:text-slate-200"
            >
              {showPassword ? 'Sembunyi' : 'Lihat'}
            </button>
          </div>
        </div>

        {editingUser && (
          <label className="flex items-center gap-2.5 rounded-lg border border-slate-700/80 bg-slate-900/40 px-3 py-2 text-sm text-slate-300">
            <input
              type="checkbox"
              checked={form.is_active}
              onChange={(event) => onChangeForm((value) => ({ ...value, is_active: event.target.checked }))}
              className="rounded border-slate-600"
            />
            Akun aktif (dapat login)
          </label>
        )}

        <div className="flex flex-wrap items-center gap-2 pt-2">
          <button type="submit" disabled={isSaving} className="btn-primary flex-1 justify-center">
            {isSaving ? <Spinner size="sm" label="Menyimpan…" /> : editingUser ? 'Simpan Perubahan' : 'Buat Akun'}
          </button>
          {editingUser && (
            <button type="button" onClick={onResetForm} disabled={isSaving} className="btn-secondary">
              Batal
            </button>
          )}
        </div>
      </form>
    </section>
  );
}
