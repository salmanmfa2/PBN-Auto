import { useEffect, useRef, useState, type MouseEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import * as apiClient from '../../services/api';
import { useAuth } from '../../contexts/AuthContext';
import { useMenuAccess } from '../../contexts/MenuAccessContext';
import type { PltPlhMonitoringRecord } from '../../types';
import {
  FAVORITES_STORAGE_KEY,
  FEATURES,
  getRoleBadgeLabel,
  readStoredKeys,
  RECENT_STORAGE_KEY,
  type Feature,
  type FeatureGroup,
} from './landingData';

export function useLandingState() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const {
    canView,
    isLoading: isLoadingMenuAccess,
    error: menuAccessError,
    showNoAuth,
    reload,
  } = useMenuAccess();

  const [notifications, setNotifications] = useState<PltPlhMonitoringRecord[]>([]);
  const [notificationError, setNotificationError] = useState<string | null>(null);
  const [developmentMenu, setDevelopmentMenu] = useState<string | null>(null);
  const [passcodeFeature, setPasscodeFeature] = useState<Feature | null>(null);
  const [passcodeInput, setPasscodeInput] = useState('');
  const [passcodeError, setPasscodeError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedGroup, setSelectedGroup] = useState<'ALL' | FeatureGroup>('ALL');
  const [onlyReady, setOnlyReady] = useState(false);
  const searchInputRef = useRef<HTMLInputElement>(null);

  const [prefersReducedMotion, setPrefersReducedMotion] = useState(false);
  const [pointerOffset, setPointerOffset] = useState({ x: 0, y: 0 });
  const [spotlightPos, setSpotlightPos] = useState({ x: 50, y: 22 });

  const [initialPreferences] = useState(() => ({
    favorites: readStoredKeys(FAVORITES_STORAGE_KEY),
    recent: readStoredKeys(RECENT_STORAGE_KEY),
  }));
  const [favoriteKeys, setFavoriteKeys] = useState(initialPreferences.favorites.keys);
  const [recentKeys, setRecentKeys] = useState(initialPreferences.recent.keys);
  const [storageError, setStorageError] = useState<string | null>(
    initialPreferences.favorites.error ?? initialPreferences.recent.error,
  );

  useEffect(() => {
    if (typeof window.matchMedia !== 'function') return;
    const mediaQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    setPrefersReducedMotion(mediaQuery.matches);
    const handleChange = (event: MediaQueryListEvent) => {
      setPrefersReducedMotion(event.matches);
      if (event.matches) setPointerOffset({ x: 0, y: 0 });
    };
    mediaQuery.addEventListener('change', handleChange);
    return () => mediaQuery.removeEventListener('change', handleChange);
  }, []);

  useEffect(() => {
    apiClient
      .getPltPlhNotifications()
      .then(setNotifications)
      .catch((error: unknown) => {
        setNotificationError(error instanceof Error ? error.message : String(error));
      });
  }, []);

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        if (passcodeFeature) {
          setPasscodeFeature(null);
          setPasscodeInput('');
          setPasscodeError(null);
          return;
        }
        if (developmentMenu) {
          setDevelopmentMenu(null);
          return;
        }
        if (searchQuery) {
          setSearchQuery('');
          return;
        }
      }

      const target = event.target;
      const isEditable =
        target instanceof HTMLElement
        && (target.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName));
      if (event.key === '/' && !event.altKey && !event.ctrlKey && !event.metaKey && !isEditable) {
        event.preventDefault();
        searchInputRef.current?.focus();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [developmentMenu, passcodeFeature, searchQuery]);

  const handlePointerMove = (event: MouseEvent<HTMLElement>) => {
    if (prefersReducedMotion) return;
    const { innerWidth, innerHeight } = window;
    if (!innerWidth || !innerHeight) return;
    const normX = event.clientX / innerWidth - 0.5;
    const normY = event.clientY / innerHeight - 0.5;
    setPointerOffset({
      x: Number((-normX * 14).toFixed(2)),
      y: Number((-normY * 10).toFixed(2)),
    });
    setSpotlightPos({
      x: Number(((event.clientX / innerWidth) * 100).toFixed(1)),
      y: Number(((event.clientY / innerHeight) * 100).toFixed(1)),
    });
  };

  const persistKeys = (storageKey: string, keys: string[]) => {
    try {
      window.localStorage.setItem(storageKey, JSON.stringify(keys));
      setStorageError(null);
    } catch (error) {
      setStorageError(
        `Preferensi menu tidak dapat disimpan: ${error instanceof Error ? error.message : String(error)}`,
      );
    }
  };

  const openVerifiedFeature = (feature: Feature) => {
    if (!feature.path) return;
    const nextRecent = [feature.key, ...recentKeys.filter((key) => key !== feature.key)].slice(0, 3);
    setRecentKeys(nextRecent);
    persistKeys(RECENT_STORAGE_KEY, nextRecent);
    navigate(feature.path);
  };

  const openFeature = (feature: Feature) => {
    if (isLoadingMenuAccess || menuAccessError) return;
    if (!canView(feature.key)) {
      showNoAuth();
      return;
    }
    if (feature.placeholder) {
      setDevelopmentMenu(feature.title);
      return;
    }
    if (!feature.path) return;

    if (feature.key === 'analisis-mutasi' && user?.auth_level !== 4) {
      setPasscodeFeature(feature);
      setPasscodeInput('');
      setPasscodeError(null);
      return;
    }

    openVerifiedFeature(feature);
  };

  const toggleFavorite = (feature: Feature) => {
    const nextFavorites = favoriteKeys.includes(feature.key)
      ? favoriteKeys.filter((key) => key !== feature.key)
      : [...favoriteKeys, feature.key];
    setFavoriteKeys(nextFavorites);
    persistKeys(FAVORITES_STORAGE_KEY, nextFavorites);
  };

  const clearRecent = () => {
    setRecentKeys([]);
    persistKeys(RECENT_STORAGE_KEY, []);
  };

  const normalizedQuery = searchQuery.trim().toLocaleLowerCase('id-ID');
  const visibleFeatures = FEATURES.filter((feature) => {
    const matchesGroup = selectedGroup === 'ALL' || feature.group === selectedGroup;
    const matchesStatus = !onlyReady || feature.status !== 'dev';
    const matchesQuery =
      !normalizedQuery
      || `${feature.title} ${feature.subtitle} ${feature.group}`
        .toLocaleLowerCase('id-ID')
        .includes(normalizedQuery);
    return matchesGroup && matchesStatus && matchesQuery;
  });

  const visibleRecent = recentKeys
    .map((key) => FEATURES.find((feature) => feature.key === key))
    .filter((feature): feature is Feature => Boolean(feature));
  const visibleFavorites = FEATURES.filter((feature) => favoriteKeys.includes(feature.key));
  const operationalCount = FEATURES.filter((f) => f.status !== 'dev').length;
  const roleInfo = getRoleBadgeLabel(user?.auth_level);
  const greetingName = user?.name?.trim() || 'Guest';

  return {
    greetingName,
    roleInfo,
    operationalCount,
    notifications,
    notificationError,
    menuAccessError,
    isLoadingMenuAccess,
    canView,
    reload,
    storageError,
    searchInputRef,
    searchQuery,
    setSearchQuery,
    normalizedQuery,
    selectedGroup,
    setSelectedGroup,
    onlyReady,
    setOnlyReady,
    visibleFeatures,
    visibleFavorites,
    visibleRecent,
    favoriteKeys,
    prefersReducedMotion,
    pointerOffset,
    spotlightPos,
    handlePointerMove,
    openFeature,
    openVerifiedFeature,
    toggleFavorite,
    clearRecent,
    developmentMenu,
    setDevelopmentMenu,
    passcodeFeature,
    setPasscodeFeature,
    passcodeInput,
    setPasscodeInput,
    passcodeError,
    setPasscodeError,
  };
}
