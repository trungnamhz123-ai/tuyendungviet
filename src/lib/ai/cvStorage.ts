import { authStorage } from '@/core/storage/auth.storage';

export interface StoredCvData {
  name: string;
  size: string;
  uploadedAt: string;
  mimeType?: string;
  base64?: string;
  extractedText?: string;
  isUploaded?: boolean;
}

export interface StoredProfileSummary {
  fullName?: string;
  phone?: string;
  title?: string;
  location?: string;
  bio?: string;
  skills?: string;
  experience?: string;
  education?: string;
}

export interface StoredAiEvaluation {
  usedProvider?: string;
  modelName?: string;
  cvScore?: number;
  cvLevel?: string;
  cvSummary?: string;
  cvStrengths?: string[];
  cvImprovements?: string[];
  detectedSkills?: string[];
  recommendations?: Array<{ jobId: string; score: number; reason: string }>;
}

const MAX_BASE64_BYTES = 3.5 * 1024 * 1024; // ~3.5MB limit for safe localStorage storage

/**
 * Extract readable text tokens from raw binary (e.g. uncompressed PDF strings) as a fallback
 * when Gemini/OpenAI API keys are not configured.
 */
function extractFallbackTextFromBuffer(buffer: ArrayBuffer): string {
  try {
    const decoder = new TextDecoder('utf-8', { fatal: false });
    const raw = decoder.decode(buffer);
    const tokens = raw.match(/[A-Za-zÀ-ỹ0-9+#._-]{2,}/g) || [];
    const unique: string[] = [];
    const seen = new Set<string>();
    for (const t of tokens) {
      if (t.length > 40) continue;
      const lower = t.toLowerCase();
      if (!seen.has(lower)) {
        seen.add(lower);
        unique.push(t);
      }
      if (unique.length >= 250) break;
    }
    return unique.join(' ');
  } catch {
    return '';
  }
}

export async function readCvFile(file: File): Promise<StoredCvData> {
  const sizeMb = (file.size / (1024 * 1024)).toFixed(2) + ' MB';
  const uploadedAt = new Date().toLocaleDateString('vi-VN');
  const mimeType = file.type || (file.name.toLowerCase().endsWith('.pdf') ? 'application/pdf' : 'application/octet-stream');

  const isPlainText =
    mimeType.startsWith('text/') ||
    /\.(txt|md|csv|json)$/i.test(file.name);

  if (isPlainText) {
    const text = await file.text();
    return {
      name: file.name,
      size: sizeMb,
      uploadedAt,
      mimeType: 'text/plain',
      extractedText: text.slice(0, 12000),
      isUploaded: true,
    };
  }

  const buffer = await file.arrayBuffer();
  const extractedText = extractFallbackTextFromBuffer(buffer);

  let base64: string | undefined;
  if (file.size <= MAX_BASE64_BYTES) {
    base64 = await new Promise<string | undefined>((resolve) => {
      const reader = new FileReader();
      reader.onload = () => {
        const result = reader.result;
        if (typeof result === 'string') {
          const commaIdx = result.indexOf(',');
          resolve(commaIdx >= 0 ? result.slice(commaIdx + 1) : result);
        } else {
          resolve(undefined);
        }
      };
      reader.onerror = () => resolve(undefined);
      reader.readAsDataURL(file);
    });
  }

  return {
    name: file.name,
    size: sizeMb,
    uploadedAt,
    mimeType,
    base64,
    extractedText: extractedText.slice(0, 8000),
    isUploaded: true,
  };
}

export const cvStorage = {
  getCv(email?: string): StoredCvData | null {
    if (typeof window === 'undefined') return null;
    try {
      const effectiveEmail = (email || authStorage.getUser()?.email || '').trim().toLowerCase();
      if (!effectiveEmail) return null;
      const raw = localStorage.getItem(`user_cv_file_${effectiveEmail}`);
      if (!raw) return null;
      return JSON.parse(raw) as StoredCvData;
    } catch {
      return null;
    }
  },

  saveCv(cv: StoredCvData, email?: string): void {
    if (typeof window === 'undefined') return;
    const effectiveEmail = (email || authStorage.getUser()?.email || '').trim().toLowerCase();
    if (!effectiveEmail) return;
    try {
      const serialized = JSON.stringify(cv);
      localStorage.setItem(`user_cv_file_${effectiveEmail}`, serialized);
      localStorage.removeItem('user_cv_file');
      window.dispatchEvent(new CustomEvent('user_cv_changed'));
    } catch {
      // If base64 exceeds localStorage quota, store without base64
      const trimmed: StoredCvData = { ...cv, base64: undefined };
      const serialized = JSON.stringify(trimmed);
      localStorage.setItem(`user_cv_file_${effectiveEmail}`, serialized);
      localStorage.removeItem('user_cv_file');
      window.dispatchEvent(new CustomEvent('user_cv_changed'));
    }
  },

  removeCv(email?: string): void {
    if (typeof window === 'undefined') return;
    const effectiveEmail = (email || authStorage.getUser()?.email || '').trim().toLowerCase();
    localStorage.removeItem('user_cv_file');
    if (effectiveEmail) {
      localStorage.removeItem(`user_cv_file_${effectiveEmail}`);
    }
    window.dispatchEvent(new CustomEvent('user_cv_changed'));
  },

  getProfile(email?: string): StoredProfileSummary | null {
    if (typeof window === 'undefined' || !email) return null;
    try {
      const raw = localStorage.getItem(`user_profile_${email}`);
      return raw ? (JSON.parse(raw) as StoredProfileSummary) : null;
    } catch {
      return null;
    }
  },

  saveProfile(profile: StoredProfileSummary, email?: string): void {
    if (typeof window === 'undefined' || !email) return;
    try {
      localStorage.setItem(`user_profile_${email}`, JSON.stringify(profile));
    } catch {}
  },

  async syncFromDb(email?: string): Promise<{
    profile: StoredProfileSummary | null;
    cv: StoredCvData | null;
    aiEvaluation: StoredAiEvaluation | null;
  } | null> {
    if (typeof window === 'undefined' || !email) return null;
    try {
      const res = await fetch(`/api/profile?email=${encodeURIComponent(email)}`);
      if (!res.ok) return null;
      const json = await res.json();
      if (!json?.success || !json.data) return null;

      const { profile, cv, aiEvaluation } = json.data as {
        profile: StoredProfileSummary | null;
        cv: StoredCvData | null;
        aiEvaluation: StoredAiEvaluation | null;
      };

      if (profile) {
        this.saveProfile(profile, email);
      }
      if (cv && cv.name) {
        this.saveCv(cv, email);
      } else {
        this.removeCv(email);
      }
      return { profile, cv, aiEvaluation };
    } catch {
      return null;
    }
  },

  async saveCvToDb(cv: StoredCvData, email?: string): Promise<boolean> {
    this.saveCv(cv, email);
    if (!email) return false;
    try {
      const res = await fetch('/api/profile', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, cv }),
      });
      return res.ok;
    } catch {
      return false;
    }
  },

  async removeCvFromDb(email?: string): Promise<boolean> {
    this.removeCv(email);
    if (!email) return false;
    try {
      const res = await fetch('/api/profile', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, removeCv: true }),
      });
      return res.ok;
    } catch {
      return false;
    }
  },

  async saveProfileToDb(profile: StoredProfileSummary, email?: string): Promise<boolean> {
    this.saveProfile(profile, email);
    if (!email) return false;
    try {
      const res = await fetch('/api/profile', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, profile }),
      });
      return res.ok;
    } catch {
      return false;
    }
  },
};
