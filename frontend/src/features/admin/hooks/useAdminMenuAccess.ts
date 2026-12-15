import { useEffect, useMemo, useState } from 'react';
import * as apiClient from '../../../services/api';
import type { MenuAccessKey, MenuAccessPolicy } from '../../../types';
import { menuAccessLabels } from '../utils/adminConstants';

interface UseAdminMenuAccessOptions {
  menuPolicies: MenuAccessPolicy[];
  reloadMenuPolicies: () => Promise<void>;
  setNotice: (notice: string | null) => void;
}

export function useAdminMenuAccess({
  menuPolicies,
  reloadMenuPolicies,
  setNotice,
}: UseAdminMenuAccessOptions) {
  const [menuAccessDraft, setMenuAccessDraft] = useState<MenuAccessPolicy[]>([]);
  const [menuSearch, setMenuSearch] = useState('');
  const [isSavingMenuAccess, setIsSavingMenuAccess] = useState(false);
  const [menuAccessError, setMenuAccessError] = useState<string | null>(null);

  const modifiedMenuKeys = useMemo(() => {
    const originalMap = new Map(menuPolicies.map((p) => [p.menu_key, p]));
    const changed = new Set<MenuAccessKey>();
    for (const draft of menuAccessDraft) {
      const orig = originalMap.get(draft.menu_key);
      if (!orig || orig.view_level !== draft.view_level || orig.edit_level !== draft.edit_level) {
        changed.add(draft.menu_key);
      }
    }
    return changed;
  }, [menuPolicies, menuAccessDraft]);

  useEffect(() => {
    if (menuPolicies.length > 0 && modifiedMenuKeys.size === 0) {
      setMenuAccessDraft(menuPolicies.map((policy) => ({ ...policy })));
    }
  }, [menuPolicies, modifiedMenuKeys.size]);

  const resetMenuAccessDraft = () => {
    setMenuAccessError(null);
    setMenuAccessDraft(menuPolicies.map((policy) => ({ ...policy })));
  };

  const updateMenuAccessDraft = (
    menuKey: MenuAccessKey,
    field: 'view_level' | 'edit_level',
    level: number,
  ) => {
    setMenuAccessError(null);
    setMenuAccessDraft((current) =>
      current.map((policy) => {
        if (policy.menu_key !== menuKey) return policy;
        if (field === 'view_level') {
          return { ...policy, view_level: level, edit_level: Math.max(policy.edit_level, level) };
        }
        return { ...policy, edit_level: Math.max(level, policy.view_level) };
      }),
    );
  };

  const saveMenuAccess = async () => {
    setMenuAccessError(null);
    setNotice(null);
    setIsSavingMenuAccess(true);
    try {
      await apiClient.updateMenuAccessSettings(menuAccessDraft);
      await reloadMenuPolicies();
      setNotice(`Pengaturan akses menu berhasil disimpan (${modifiedMenuKeys.size} kebijakan diperbarui).`);
    } catch (saveError) {
      setMenuAccessError(saveError instanceof Error ? saveError.message : String(saveError));
    } finally {
      setIsSavingMenuAccess(false);
    }
  };

  const normalizedMenuQuery = menuSearch.trim().toLowerCase();
  const filteredMenuPolicies = useMemo(
    () =>
      menuAccessDraft.filter((policy) => {
        if (!normalizedMenuQuery) return true;
        const label = menuAccessLabels[policy.menu_key] ?? policy.menu_key;
        return `${label} ${policy.menu_key}`.toLowerCase().includes(normalizedMenuQuery);
      }),
    [menuAccessDraft, normalizedMenuQuery],
  );

  const originalPolicyMap = useMemo(
    () => new Map(menuPolicies.map((policy) => [policy.menu_key, policy])),
    [menuPolicies],
  );

  return {
    menuAccessDraft,
    filteredMenuPolicies,
    modifiedMenuKeys,
    originalPolicyMap,
    menuSearch,
    setMenuSearch,
    isSavingMenuAccess,
    menuAccessError,
    resetMenuAccessDraft,
    updateMenuAccessDraft,
    saveMenuAccess,
  };
}
