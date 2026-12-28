import type { AppState } from '../types';

export interface AuthStatus {
  configured: boolean;
  source: 'env' | 'claimed' | 'none';
  authenticated: boolean;
}

export async function fetchAuthStatus(token: string | null): Promise<AuthStatus> {
  const res = await fetch('/api/auth/status', {
    headers: token ? { Authorization: `Bearer ${token}` } : {},
  });
  if (!res.ok) {
    throw new Error('Could not check authentication status.');
  }
  return (await res.json()) as AuthStatus;
}

export async function claimOwnerPassword(
  password: string
): Promise<{ token: string; expiresAt: number }> {
  const res = await fetch('/api/auth/setup', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ password }),
  });
  const data = (await res.json()) as { token?: string; expiresAt?: number; error?: string };
  if (!res.ok || !data.token) {
    throw new Error(data.error || 'Could not claim owner password.');
  }
  return { token: data.token, expiresAt: data.expiresAt ?? 0 };
}

export async function loginOwner(
  password: string
): Promise<{ token: string; expiresAt: number }> {
  const res = await fetch('/api/auth/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ password }),
  });
  const data = (await res.json()) as { token?: string; expiresAt?: number; error?: string };
  if (!res.ok || !data.token) {
    throw new Error(data.error || 'Sign-in failed.');
  }
  return { token: data.token, expiresAt: data.expiresAt ?? 0 };
}

export async function logoutOwner(token: string | null): Promise<void> {
  if (!token) return;
  try {
    await fetch('/api/auth/logout', {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
    });
  } catch {
    // Ignore network errors during logout
  }
}

export async function fetchPublishedSite(): Promise<{ exists: boolean; state: AppState | null }> {
  const res = await fetch('/api/site');
  if (!res.ok) {
    throw new Error('Could not load published site content.');
  }
  return (await res.json()) as { exists: boolean; state: AppState | null };
}

export async function savePublishedSite(
  state: AppState,
  token: string
): Promise<{ ok: boolean; unauthorized?: boolean; error?: string }> {
  try {
    const res = await fetch('/api/site', {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(state),
    });
    if (res.status === 401) {
      return { ok: false, unauthorized: true, error: 'Session expired. Please sign in again.' };
    }
    if (!res.ok) {
      const data = (await res.json().catch(() => ({}))) as { error?: string };
      return { ok: false, error: data.error || 'Failed to save changes to server.' };
    }
    return { ok: true };
  } catch {
    return { ok: false, error: 'Network error while saving changes.' };
  }
}
