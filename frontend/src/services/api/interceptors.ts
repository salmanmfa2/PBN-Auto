import { api } from './client';

api.interceptors.response.use(
  (res) => res,
  async (err) => {
    const detail =
      err.response?.data?.detail ??
      err.message ??
      'An unexpected error occurred.';
    if (err.response?.data instanceof Blob) {
      const responseText = await err.response.data.text();
      try {
        const responseBody = JSON.parse(responseText) as { detail?: unknown };
        return Promise.reject(
          new Error(
            typeof responseBody.detail === 'string'
              ? responseBody.detail
              : responseText || err.message,
          ),
        );
      } catch {
        return Promise.reject(new Error(responseText || err.message));
      }
    }
    return Promise.reject(new Error(typeof detail === 'string' ? detail : JSON.stringify(detail)));
  },
);
