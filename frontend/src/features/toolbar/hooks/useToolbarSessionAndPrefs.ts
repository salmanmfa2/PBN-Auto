import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import * as apiClient from '../../../services/api';
import { useAuth } from '../../../contexts/AuthContext';
import type { ThemeName } from '../../../types';
import {
  getLandingUiMode,
  LANDING_UI_CHANGED_EVENT,
  setLandingUiMode,
  setSessionLandingUiMode,
  type LandingUiMode,
} from '../../../utils/landingUi';
import {
  THEME_OPTIONS,
  THEME_STORAGE_KEY,
  TOOLBAR_HIDDEN_STORAGE_KEY,
  type PatchNoteVersion,
} from '../data/patchNotes';
import {
  applyDocumentTheme,
  wibDateTimeFormatter,
  type ApiTestState,
  type ToolbarDialog,
} from '../utils/toolbarHelpers';

/**
 * Manages toolbar clock/session countdown, theme & landing-UI preferences, diagnostics, and dialog state.
 */
export function useToolbarSessionAndPrefs() {
  const navigate = useNavigate();
  const { mode, user, logout } = useAuth();
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);
  const [currentTime, setCurrentTime] = useState(() => wibDateTimeFormatter.format(new Date()));
  const [sessionRemainingSeconds, setSessionRemainingSeconds] = useState<number | null>(null);
  const [sessionRefreshing, setSessionRefreshing] = useState(false);
  const [activeDialog, setActiveDialog] = useState<ToolbarDialog>(null);
  const [selectedPatchVersion, setSelectedPatchVersion] = useState<PatchNoteVersion>('2.0');
  const [apiTestState, setApiTestState] = useState<ApiTestState>('idle');
  const [apiDiagnostics, setApiDiagnostics] = useState<apiClient.ApiDiagnostic[]>([]);
  const [apiElapsedMs, setApiElapsedMs] = useState<number | null>(null);
  const [theme, setTheme] = useState<ThemeName>('default');
  const [themeMenuOpen, setThemeMenuOpen] = useState(false);
  const [themeSaving, setThemeSaving] = useState(false);
  const [themeError, setThemeError] = useState<string | null>(null);
  const [showExtraTools, setShowExtraTools] = useState(false);
  const [isToolbarTotallyHidden, setIsToolbarTotallyHidden] = useState(() => {
    try {
      return window.localStorage.getItem(TOOLBAR_HIDDEN_STORAGE_KEY) === 'true';
    } catch {
      return false;
    }
  });
  const [landingUiMode, setLandingUiModeState] = useState(getLandingUiMode);

  const closeButtonRef = useRef<HTMLButtonElement>(null);
  const themeMenuRef = useRef<HTMLDivElement>(null);
  const themeRequestId = useRef(0);

  useEffect(() => {
    const timer = window.setInterval(() => {
      setCurrentTime(wibDateTimeFormatter.format(new Date()));
      if (mode === 'user') {
        const expiresAt = window.localStorage.getItem(
          apiClient.AUTH_SESSION_EXPIRATION_STORAGE_KEY,
        );
        if (expiresAt) {
          const remaining = Math.max(
            0,
            Math.floor((new Date(expiresAt).getTime() - Date.now()) / 1000),
          );
          setSessionRemainingSeconds(remaining);
        }
      } else {
        setSessionRemainingSeconds(null);
      }
    }, 1000);
    return () => window.clearInterval(timer);
  }, [mode]);

  useEffect(() => {
    if (!themeMenuOpen) return;
    const handleOutsideClick = (event: MouseEvent) => {
      if (themeMenuRef.current && !themeMenuRef.current.contains(event.target as Node)) {
        setThemeMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutsideClick);
    return () => document.removeEventListener('mousedown', handleOutsideClick);
  }, [themeMenuOpen]);

  useEffect(() => {
    const handleLandingUiChange = (event: Event) => {
      const customEvent = event as CustomEvent<LandingUiMode>;
      setLandingUiModeState(customEvent.detail);
    };
    window.addEventListener(LANDING_UI_CHANGED_EVENT, handleLandingUiChange);
    return () => window.removeEventListener(LANDING_UI_CHANGED_EVENT, handleLandingUiChange);
  }, []);

  useEffect(() => {
    let active = true;
    if (mode === 'user') {
      void apiClient.getLandingUiPreference()
        .then((savedMode) => {
          if (active) setLandingUiModeState(savedMode);
        })
        .catch(() => undefined);
    } else if (mode === 'guest') {
      setLandingUiModeState('legacy');
    }
    return () => {
      active = false;
    };
  }, [mode, user?.user]);

  useEffect(() => {
    let active = true;
    const requestId = ++themeRequestId.current;
    const applyTheme = (nextTheme: ThemeName) => {
      setTheme(nextTheme);
      applyDocumentTheme(nextTheme);
    };

    setThemeError(null);
    if (mode === 'user') {
      apiClient.getThemePreference()
        .then((savedTheme) => {
          if (active && requestId === themeRequestId.current) applyTheme(savedTheme);
        })
        .catch((error: unknown) => {
          if (!active || requestId !== themeRequestId.current) return;
          applyTheme('default');
          setThemeError(`Could not load your saved appearance: ${error instanceof Error ? error.message : String(error)}`);
          setThemeMenuOpen(true);
        });
    } else if (mode === 'guest') {
      try {
        const savedTheme = window.localStorage.getItem(THEME_STORAGE_KEY);
        const validTheme = THEME_OPTIONS.find((option) => option.value === savedTheme)?.value ?? 'default';
        applyTheme(validTheme);
      } catch (error) {
        setThemeError(`Could not load your saved appearance: ${error instanceof Error ? error.message : String(error)}`);
        setThemeMenuOpen(true);
        applyTheme('default');
      }
    }

    return () => {
      active = false;
    };
  }, [mode, user?.user]);

  useEffect(() => {
    if (!activeDialog) return;
    closeButtonRef.current?.focus();
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setActiveDialog(null);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [activeDialog]);

  const runApiTest = async () => {
    setApiTestState('checking');
    setApiDiagnostics([]);
    setApiElapsedMs(null);
    setActiveDialog('api');
    const startedAt = performance.now();
    try {
      const results = await apiClient.runApiDiagnostics();
      setApiDiagnostics(results);
      setApiElapsedMs(performance.now() - startedAt);
      setApiTestState(results.every((result) => result.passed) ? 'online' : 'offline');
    } catch (error) {
      setApiDiagnostics([{
        id: 'api',
        label: 'Pengujian API',
        passed: false,
        detail: error instanceof Error ? error.message : String(error),
      }]);
      setApiElapsedMs(performance.now() - startedAt);
      setApiTestState('offline');
    }
  };

  const handleAccountAction = async () => {
    await logout();
    navigate('/login');
  };

  const refreshAuthenticatedSession = async () => {
    if (mode !== 'user' || sessionRefreshing) return;
    setSessionRefreshing(true);
    try {
      const refreshed = await apiClient.refreshSession();
      window.localStorage.setItem(apiClient.AUTH_TOKEN_STORAGE_KEY, refreshed.token);
      window.localStorage.setItem(
        apiClient.AUTH_SESSION_EXPIRATION_STORAGE_KEY,
        refreshed.expires_at,
      );
      setSessionRemainingSeconds(
        Math.max(
          0,
          Math.floor((new Date(refreshed.expires_at).getTime() - Date.now()) / 1000),
        ),
      );
    } catch {
      window.dispatchEvent(new Event(apiClient.AUTH_SESSION_EXPIRED_EVENT));
    } finally {
      setSessionRefreshing(false);
    }
  };

  const handleThemeChange = async (nextTheme: ThemeName) => {
    themeRequestId.current += 1;
    setTheme(nextTheme);
    applyDocumentTheme(nextTheme);
    setThemeError(null);
    setThemeSaving(true);
    try {
      if (mode === 'user') {
        await apiClient.updateThemePreference(nextTheme);
      } else {
        window.localStorage.setItem(THEME_STORAGE_KEY, nextTheme);
      }
      setThemeMenuOpen(false);
    } catch (error) {
      setThemeError(`Could not save your appearance: ${error instanceof Error ? error.message : String(error)}`);
    } finally {
      setThemeSaving(false);
    }
  };

  const toggleTotalHide = (hidden: boolean) => {
    setIsToolbarTotallyHidden(hidden);
    if (hidden) setThemeMenuOpen(false);
    try {
      window.localStorage.setItem(TOOLBAR_HIDDEN_STORAGE_KEY, String(hidden));
    } catch {
      // Ignore storage failures in restricted contexts.
    }
  };

  const toggleLandingUi = async () => {
    const nextMode = landingUiMode === 'legacy' ? 'alternative' : 'legacy';
    setLandingUiModeState(nextMode);
    if (mode === 'user') {
      setLandingUiMode(nextMode);
      try {
        await apiClient.updateLandingUiPreference(nextMode);
      } catch {
        // localStorage fallback remains active if the server preference cannot be saved.
      }
    } else {
      setSessionLandingUiMode(nextMode);
    }
  };

  return {
    navigate,
    mode,
    user,
    mobileDrawerOpen,
    setMobileDrawerOpen,
    currentTime,
    sessionRemainingSeconds,
    sessionRefreshing,
    activeDialog,
    setActiveDialog,
    selectedPatchVersion,
    setSelectedPatchVersion,
    apiTestState,
    apiDiagnostics,
    apiElapsedMs,
    theme,
    themeMenuOpen,
    setThemeMenuOpen,
    themeSaving,
    themeError,
    showExtraTools,
    setShowExtraTools,
    isToolbarTotallyHidden,
    landingUiMode,
    closeButtonRef,
    themeMenuRef,
    runApiTest,
    handleAccountAction,
    refreshAuthenticatedSession,
    handleThemeChange,
    toggleTotalHide,
    toggleLandingUi,
  };
}
