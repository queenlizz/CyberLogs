import { DEFAULT_STATE } from '../data/defaults';
import type { AppState } from '../types';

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
      profile: { ...DEFAULT_STATE.profile, ...(parsed.profile ?? {}) },
      contact: { ...DEFAULT_STATE.contact, ...(parsed.contact ?? {}) },
      aboutSections: Array.isArray(parsed.aboutSections) ? parsed.aboutSections : [],
      contactSections: Array.isArray(parsed.contactSections) ? parsed.contactSections : [],
      customPages: Array.isArray(parsed.customPages) ? parsed.customPages : [],
      settings: { ...DEFAULT_STATE.settings, ...(parsed.settings ?? {}) },
    };
    return { state: merged };
  } catch {
    return { error: 'Could not parse JSON backup file.' };
  }
}

export async function fileToOptimizedDataUrl(
  file: File,
  maxDimension = 960,
  quality = 0.72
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
      if (file.type === 'image/svg+xml' && result.length < 180_000) {
        resolve(result);
        return;
      }
      const img = new Image();
      img.onerror = () => resolve(result);
      img.onload = () => {
        let { width, height } = img;
        const scale = Math.min(1, maxDimension / Math.max(width, height));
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
        resolve(canvas.toDataURL('image/jpeg', quality));
      };
      img.src = result;
    };
    reader.readAsDataURL(file);
  });
}

export function createId(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
}
