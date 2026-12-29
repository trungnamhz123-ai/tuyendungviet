import { APP_CONFIG } from '@/lib/config';
import { User } from '@/types/common';

export type PortalScope = 'admin' | 'recruiter' | 'candidate';

function detectCurrentPortal(): PortalScope {
  if (typeof window === 'undefined') return 'candidate';
  const pathname = window.location.pathname || '/';
  if (
    pathname.startsWith('/dashboard') ||
    pathname.startsWith('/users') ||
    pathname.startsWith('/companies') ||
    pathname.startsWith('/admin-jobs') ||
    pathname.startsWith('/admin-chatbox') ||
    pathname.startsWith('/contacts') ||
    pathname.startsWith('/resumes') ||
    pathname.startsWith('/admin')
  ) {
    return 'admin';
  }
  if (
    pathname.startsWith('/tuyen-dung') ||
    pathname.startsWith('/jobs') ||
    pathname.startsWith('/applications') ||
    pathname.startsWith('/nha-tuyen-dung')
  ) {
    return 'recruiter';
  }
  if (pathname.startsWith('/login')) {
    const p = new URLSearchParams(window.location.search).get('portal');
    if (p === 'admin' || p === 'recruiter' || p === 'candidate') return p;
  }
  return 'candidate';
}

function getPortalFromRole(role?: string): PortalScope {
  if (role === 'Admin') return 'admin';
  if (role === 'Recruiter') return 'recruiter';
  return 'candidate';
}

function getPortalStorageKey(portal: PortalScope): string {
  return `${APP_CONFIG.STORAGE_KEYS.USER_INFO}_${portal}`;
}

export const authStorage = {
  getCurrentPortal(): PortalScope {
    return detectCurrentPortal();
  },

  getUser(portalOverride?: PortalScope): User | null {
    if (typeof window === 'undefined') return null;
    const portal = portalOverride || detectCurrentPortal();
    const scopedRaw = localStorage.getItem(getPortalStorageKey(portal));
    if (scopedRaw) {
      try {
        return JSON.parse(scopedRaw) as User;
      } catch {
        return null;
      }
    }

    // Fallback to legacy key only if role matches current portal
    const rawData = localStorage.getItem(APP_CONFIG.STORAGE_KEYS.USER_INFO);
    if (!rawData) return null;
    try {
      const parsed = JSON.parse(rawData) as User;
      if (getPortalFromRole(parsed.role) === portal) {
        return parsed;
      }
      return null;
    } catch {
      return null;
    }
  },

  setUser(user: User): void {
    if (typeof window === 'undefined') return;
    const portal = getPortalFromRole(user.role);
    localStorage.setItem(getPortalStorageKey(portal), JSON.stringify(user));
    localStorage.setItem(APP_CONFIG.STORAGE_KEYS.USER_INFO, JSON.stringify(user));
    window.dispatchEvent(new CustomEvent('auth_changed', { detail: { user, portal } }));
  },

  clearAuth(portalOverride?: PortalScope): void {
    if (typeof window === 'undefined') return;
    const portal = portalOverride || detectCurrentPortal();
    localStorage.removeItem(getPortalStorageKey(portal));

    // Also clear legacy key if it belongs to this portal
    const rawLegacy = localStorage.getItem(APP_CONFIG.STORAGE_KEYS.USER_INFO);
    if (rawLegacy) {
      try {
        const parsed = JSON.parse(rawLegacy) as User;
        if (getPortalFromRole(parsed.role) === portal) {
          localStorage.removeItem(APP_CONFIG.STORAGE_KEYS.USER_INFO);
        }
      } catch { }
    }

    // Clear portal-specific cookies client-side as well
    document.cookie = `${portal}_auth_token=; path=/; max-age=0`;
    document.cookie = `${portal}_user_role=; path=/; max-age=0`;

    sessionStorage.removeItem('ai_chat_ticket_id');
    window.dispatchEvent(new CustomEvent('auth_logout', { detail: { portal } }));
    window.dispatchEvent(new CustomEvent('auth_changed', { detail: { user: null, portal } }));
  },
};
