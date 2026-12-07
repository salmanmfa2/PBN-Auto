import axios from 'axios';
import type { AuthUser } from '../../types';

export const BASE_URL =
  import.meta.env.VITE_API_URL ?? `http://${window.location.hostname}:8000`;

export const AUTH_TOKEN_STORAGE_KEY = 'pbn.auth.token';
export const AUTH_GUEST_STORAGE_KEY = 'pbn.auth.guest';
export const AUTH_SESSION_EXPIRATION_STORAGE_KEY = 'pbn.auth.expires-at';
export const AUTH_SESSION_EXPIRED_EVENT = 'pbn:auth-session-expired';

export const api = axios.create({
  baseURL: BASE_URL,
  timeout: 60_000,
});

function dispatchSessionExpiredEvent(): void {
  if (window.localStorage.getItem(AUTH_TOKEN_STORAGE_KEY)) {
    window.dispatchEvent(new Event(AUTH_SESSION_EXPIRED_EVENT));
  }
}

async function verifySessionAfterForbiddenResponse(): Promise<void> {
  const token = window.localStorage.getItem(AUTH_TOKEN_STORAGE_KEY);
  if (!token) return;

  try {
    await axios.get<AuthUser>('/auth/me', {
      baseURL: BASE_URL,
      timeout: 60_000,
      headers: { Authorization: `Bearer ${token}` },
    });
  } catch (error: unknown) {
    if (
      axios.isAxiosError(error)
      && (error.response?.status === 401 || error.response?.status === 403)
    ) {
      dispatchSessionExpiredEvent();
    }
  }
}

api.interceptors.request.use((config) => {
  const token = window.localStorage.getItem(AUTH_TOKEN_STORAGE_KEY);
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error: unknown) => {
    if (axios.isAxiosError<{ detail?: unknown }>(error)) {
      const status = error.response?.status;
      const detail = error.response?.data?.detail;
      const isExpiredSession =
        status === 401
        || (
          status === 403
          && typeof detail === 'string'
          && /session (expired|invalid)|authentication is required/i.test(detail)
        );

      if (isExpiredSession) {
        dispatchSessionExpiredEvent();
      } else if (status === 403) {
        void verifySessionAfterForbiddenResponse();
      }
    }

    return Promise.reject(error);
  },
);
