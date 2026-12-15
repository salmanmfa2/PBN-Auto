import { api } from './client';
import type {
  AuthRegistrationPayload,
  AuthSessionResponse,
  AuthUser,
  LandingUiName,
  MenuAccessPolicy,
  ThemeName,
} from '../../types';

export async function login(user: string, password: string): Promise<AuthSessionResponse> {
  const { data } = await api.post<AuthSessionResponse>('/auth/login', { user, password });
  return data;
}

export async function register(payload: AuthRegistrationPayload): Promise<AuthUser> {
  const { data } = await api.post<AuthUser>('/auth/register', payload);
  return data;
}

export async function getCurrentUser(): Promise<AuthUser> {
  const { data } = await api.get<AuthUser>('/auth/me');
  return data;
}

export async function getSessionStatus(): Promise<{ expires_at: string }> {
  const { data } = await api.get<{ expires_at: string }>('/auth/session');
  return data;
}

export async function refreshSession(): Promise<AuthSessionResponse> {
  const { data } = await api.post<AuthSessionResponse>('/auth/refresh');
  return data;
}

export async function getMenuAccessSettings(): Promise<MenuAccessPolicy[]> {
  const { data } = await api.get<{ policies: MenuAccessPolicy[] }>('/menu-access');
  return data.policies;
}

export async function updateMenuAccessSettings(
  policies: MenuAccessPolicy[],
): Promise<MenuAccessPolicy[]> {
  const { data } = await api.put<{ policies: MenuAccessPolicy[] }>('/menu-access', { policies });
  return data.policies;
}

export async function getThemePreference(): Promise<ThemeName> {
  const { data } = await api.get<{ theme: ThemeName }>('/auth/preferences/theme');
  return data.theme;
}

export async function updateThemePreference(theme: ThemeName): Promise<void> {
  await api.put('/auth/preferences/theme', { theme });
}

export async function getLandingUiPreference(): Promise<LandingUiName> {
  const { data } = await api.get<{ landing_ui: LandingUiName }>(
    '/auth/preferences/landing-ui',
  );
  return data.landing_ui;
}

export async function updateLandingUiPreference(
  landingUi: LandingUiName,
): Promise<void> {
  await api.put('/auth/preferences/landing-ui', { landing_ui: landingUi });
}

export async function logout(): Promise<void> {
  await api.post('/auth/logout');
}
