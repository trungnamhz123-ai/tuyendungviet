import { APP_CONFIG } from '@/lib/config';

export const tokenStorage = {
  getToken(): string | null {
    if (typeof window === 'undefined') return null;
    return localStorage.getItem(APP_CONFIG.STORAGE_KEYS.ACCESS_TOKEN);
  },

  setToken(token: string): void {
    if (typeof window === 'undefined') return;
    localStorage.setItem(APP_CONFIG.STORAGE_KEYS.ACCESS_TOKEN, token);
  },

  clearToken(): void {
    if (typeof window === 'undefined') return;
    localStorage.removeItem(APP_CONFIG.STORAGE_KEYS.ACCESS_TOKEN);
    localStorage.removeItem(APP_CONFIG.STORAGE_KEYS.REFRESH_TOKEN);
  },

  getRefreshToken(): string | null {
    if (typeof window === 'undefined') return null;
    return localStorage.getItem(APP_CONFIG.STORAGE_KEYS.REFRESH_TOKEN);
  },

  setRefreshToken(token: string): void {
    if (typeof window === 'undefined') return;
    localStorage.setItem(APP_CONFIG.STORAGE_KEYS.REFRESH_TOKEN, token);
  },
};
