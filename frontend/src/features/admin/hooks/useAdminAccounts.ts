import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react';
import * as apiClient from '../../../services/api';
import type { AdminUserUpdatePayload, AuthUser } from '../../../types';
import {
  emptyUserForm,
  type UserForm,
  type UserRoleFilter,
  type UserStatusFilter,
} from '../utils/adminConstants';
import { authLevelLabel } from '../utils/adminFormatters';

interface UseAdminAccountsOptions {
  canManageAdmin: boolean;
  currentUser: AuthUser | null;
  setError: (error: string | null) => void;
  setNotice: (notice: string | null) => void;
}

export function useAdminAccounts({
  canManageAdmin,
  currentUser,
  setError,
  setNotice,
}: UseAdminAccountsOptions) {
  const [userSearch, setUserSearch] = useState('');
  const [userRoleFilter, setUserRoleFilter] = useState<UserRoleFilter>('all');
  const [userStatusFilter, setUserStatusFilter] = useState<UserStatusFilter>('all');
  const [users, setUsers] = useState<AuthUser[]>([]);
  const [isLoading, setIsLoading] = useState(canManageAdmin);
  const [isSaving, setIsSaving] = useState(false);
  const [editingUser, setEditingUser] = useState<string | null>(null);
  const [showPassword, setShowPassword] = useState(false);
  const [form, setForm] = useState<UserForm>(emptyUserForm);

  const refreshUsers = useCallback(async () => {
    if (!canManageAdmin) return;
    setError(null);
    try {
      setUsers(await apiClient.listAdminUsers());
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : String(loadError));
    } finally {
      setIsLoading(false);
    }
  }, [canManageAdmin, setError]);

  useEffect(() => {
    void refreshUsers();
  }, [refreshUsers]);

  const resetForm = () => {
    setForm(emptyUserForm);
    setEditingUser(null);
    setShowPassword(false);
  };

  const submitUser = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);
    setNotice(null);
    if (!editingUser && /\s/.test(form.user)) {
      setError('Username tidak boleh mengandung spasi.');
      return;
    }
    setIsSaving(true);
    try {
      if (editingUser) {
        const payload: AdminUserUpdatePayload = {
          name: form.name,
          auth_level: form.auth_level,
          is_active: form.is_active,
          ...(form.password ? { password: form.password } : {}),
        };
        await apiClient.updateAdminUser(editingUser, payload);
        setNotice(`Akun ${editingUser} berhasil diperbarui.`);
      } else {
        await apiClient.createAdminUser({
          user: form.user,
          name: form.name,
          auth_level: form.auth_level,
          password: form.password,
        });
        setNotice(`Akun ${form.user} berhasil dibuat.`);
      }
      resetForm();
      await refreshUsers();
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : String(saveError));
    } finally {
      setIsSaving(false);
    }
  };

  const startEditing = (account: AuthUser) => {
    if (account.auth_level === 4 && currentUser?.auth_level !== 4) return;
    setEditingUser(account.user);
    setShowPassword(false);
    setForm({
      user: account.user,
      name: account.name,
      auth_level: account.auth_level,
      password: '',
      is_active: account.is_active,
    });
    setNotice(null);
    setError(null);
  };

  const removeUser = async (account: AuthUser) => {
    if (!window.confirm(`Hapus akun "${account.user}"? Tindakan ini tidak dapat dibatalkan.`)) return;
    setError(null);
    setNotice(null);
    try {
      await apiClient.deleteAdminUser(account.user);
      if (editingUser === account.user) resetForm();
      setNotice(`Akun ${account.user} berhasil dihapus.`);
      await refreshUsers();
    } catch (deleteError) {
      setError(deleteError instanceof Error ? deleteError.message : String(deleteError));
    }
  };

  const normalizedUserQuery = userSearch.trim().toLowerCase();
  const filteredUsers = useMemo(
    () =>
      users.filter((account) => {
        const matchesQuery =
          !normalizedUserQuery
          || `${account.user} ${account.name} ${authLevelLabel(account.auth_level)}`
            .toLowerCase()
            .includes(normalizedUserQuery);
        const matchesRole = userRoleFilter === 'all' || account.auth_level === userRoleFilter;
        const matchesStatus =
          userStatusFilter === 'all'
          || (userStatusFilter === 'active' && account.is_active)
          || (userStatusFilter === 'inactive' && !account.is_active);
        return matchesQuery && matchesRole && matchesStatus;
      }),
    [users, normalizedUserQuery, userRoleFilter, userStatusFilter],
  );

  const activeUsersCount = useMemo(
    () => users.filter((account) => account.is_active).length,
    [users],
  );

  const resetUserFilters = () => {
    setUserSearch('');
    setUserRoleFilter('all');
    setUserStatusFilter('all');
  };

  return {
    users,
    filteredUsers,
    activeUsersCount,
    userSearch,
    setUserSearch,
    userRoleFilter,
    setUserRoleFilter,
    userStatusFilter,
    setUserStatusFilter,
    resetUserFilters,
    isLoading,
    isSaving,
    editingUser,
    showPassword,
    setShowPassword,
    form,
    setForm,
    resetForm,
    submitUser,
    startEditing,
    removeUser,
  };
}
