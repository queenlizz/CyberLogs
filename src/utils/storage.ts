import { INITIAL_STATE } from '../data/seedData';
import type { AppState } from '../types';

const STORAGE_KEY = 'cipherlog_ctf_catalog_v1';

export function loadState(): AppState {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return INITIAL_STATE;
    const parsed = JSON.parse(raw) as Partial<AppState>;
    if (!parsed || typeof parsed !== 'object') return INITIAL_STATE;
    return {
      version: 1,
      solves: Array.isArray(parsed.solves) ? parsed.solves : INITIAL_STATE.solves,
      profile: { ...INITIAL_STATE.profile, ...(parsed.profile ?? {}) },
      contact: { ...INITIAL_STATE.contact, ...(parsed.contact ?? {}) },
      aboutSections: Array.isArray(parsed.aboutSections)
        ? parsed.aboutSections
        : INITIAL_STATE.aboutSections,
      contactSections: Array.isArray(parsed.contactSections)
        ? parsed.contactSections
        : INITIAL_STATE.contactSections,
      customPages: Array.isArray(parsed.customPages)
        ? parsed.customPages
        : INITIAL_STATE.customPages,
      settings: { ...INITIAL_STATE.settings, ...(parsed.settings ?? {}) },
    };
  } catch {
    return INITIAL_STATE;
  }
}

export function saveState(state: AppState): { ok: boolean; error?: string } {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    return { ok: true };
  } catch (err) {
    const message =
      err instanceof Error
        ? err.message
        : 'Browser storage quota exceeded. Try removing large images or exporting a JSON backup.';
    return { ok: false, error: message };
  }
}

export function exportStateJson(state: AppState): void {
  const payload = JSON.stringify(
    {
      ...state,
      exportedAt: new Date().toISOString(),
    },
    null,
    2
  );
  const blob = new Blob([payload], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  const stamp = new Date().toISOString().slice(0, 10);
  a.href = url;
  a.download = `cipherlog-backup-${stamp}.json`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function parseImportedState(jsonText: string): { state?: AppState; error?: string } {
  try {
    const parsed = JSON.parse(jsonText) as Partial<AppState>;
    if (!parsed || typeof parsed !== 'object' || !Array.isArray(parsed.solves)) {
      return { error: 'Invalid backup file: expected a JSON export with a solves array.' };
    }
    const merged: AppState = {
      version: 1,
      solves: parsed.solves,
      profile: { ...INITIAL_STATE.profile, ...(parsed.profile ?? {}) },
      contact: { ...INITIAL_STATE.contact, ...(parsed.contact ?? {}) },
      aboutSections: Array.isArray(parsed.aboutSections) ? parsed.aboutSections : [],
      contactSections: Array.isArray(parsed.contactSections) ? parsed.contactSections : [],
      customPages: Array.isArray(parsed.customPages) ? parsed.customPages : [],
      settings: { ...INITIAL_STATE.settings, ...(parsed.settings ?? {}) },
    };
    return { state: merged };
  } catch {
    return { error: 'Could not parse JSON backup file.' };
  }
}

export async function fileToOptimizedDataUrl(
  file: File,
  maxDimension = 1400,
  quality = 0.84
): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Failed to read image file.'));
    reader.onload = () => {
      const result = typeof reader.result === 'string' ? reader.result : '';
      if (!result) {
        reject(new Error('Empty image data.'));
        return;
      }
      // Keep SVGs and small PNGs/GIFs untouched
      if (file.type === 'image/svg+xml' || file.size < 180_000) {
        resolve(result);
        return;
      }
      const img = new Image();
      img.onerror = () => resolve(result);
      img.onload = () => {
        let { width, height } = img;
        if (width <= maxDimension && height <= maxDimension) {
          resolve(result);
          return;
        }
        const scale = Math.min(maxDimension / width, maxDimension / height);
        width = Math.round(width * scale);
        height = Math.round(height * scale);
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(result);
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        const outType = file.type === 'image/png' ? 'image/png' : 'image/jpeg';
        resolve(canvas.toDataURL(outType, quality));
      };
      img.src = result;
    };
    reader.readAsDataURL(file);
  });
}

export function createId(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
}
