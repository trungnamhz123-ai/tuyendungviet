import { authStorage } from '@/core/storage/auth.storage';

export const jobStorage = {
  getFavoriteJobIds(email?: string): string[] {
    if (typeof window === 'undefined') return [];
    try {
      const user = authStorage.getUser();
      const currentEmail = (email || user?.email || '').trim().toLowerCase();
      if (!currentEmail) return [];
      const userRaw = localStorage.getItem(`favorite_jobs_${currentEmail}`);
      const userList: string[] = userRaw ? JSON.parse(userRaw) : [];
      return Array.from(new Set(userList));
    } catch {
      return [];
    }
  },

  isFavorite(jobId: string, email?: string): boolean {
    const list = this.getFavoriteJobIds(email);
    return list.includes(jobId);
  },

  toggleFavorite(jobId: string, email?: string): boolean {
    if (typeof window === 'undefined') return false;
    try {
      const user = authStorage.getUser();
      const currentEmail = (email || user?.email || '').trim().toLowerCase();
      if (!currentEmail) return false;
      const list = this.getFavoriteJobIds(currentEmail);
      let updated: string[];
      let isNowFavorite = false;

      if (list.includes(jobId)) {
        updated = list.filter((id) => id !== jobId);
        isNowFavorite = false;
      } else {
        updated = [...list, jobId];
        isNowFavorite = true;
      }

      localStorage.setItem(`favorite_jobs_${currentEmail}`, JSON.stringify(updated));
      localStorage.removeItem('favorite_job_ids');
      window.dispatchEvent(new CustomEvent('favorite_jobs_changed', { detail: { jobId, isFavorite: isNowFavorite } }));
      return isNowFavorite;
    } catch {
      return false;
    }
  },

  getAppliedJobIds(email?: string): string[] {
    if (typeof window === 'undefined') return [];
    try {
      const user = authStorage.getUser();
      const currentEmail = (email || user?.email || '').trim().toLowerCase();
      if (!currentEmail) return [];
      const userRaw = localStorage.getItem(`applied_jobs_${currentEmail}`);
      const userList: string[] = userRaw ? JSON.parse(userRaw) : [];
      return Array.from(new Set(userList));
    } catch {
      return [];
    }
  },

  isApplied(jobId: string, email?: string): boolean {
    const list = this.getAppliedJobIds(email);
    return list.includes(jobId);
  },

  addAppliedJob(jobId: string, email?: string): void {
    if (typeof window === 'undefined') return;
    try {
      const user = authStorage.getUser();
      const currentEmail = (email || user?.email || '').trim().toLowerCase();
      if (!currentEmail) return;
      const list = this.getAppliedJobIds(currentEmail);
      if (!list.includes(jobId)) {
        const updated = [...list, jobId];
        localStorage.setItem(`applied_jobs_${currentEmail}`, JSON.stringify(updated));
        localStorage.removeItem('applied_job_ids');
        window.dispatchEvent(new CustomEvent('applied_jobs_changed', { detail: { jobId } }));
      }
    } catch {}
  },
};
