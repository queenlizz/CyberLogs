import React, { useEffect, useState } from 'react';
import { Lock, ShieldCheck, X } from 'lucide-react';
import { claimOwnerPassword, loginOwner, type AuthStatus } from '../utils/api';
import { formatHeaderLabel } from '../utils/formatLabel';

interface OwnerAuthModalProps {
  open: boolean;
  authStatus: AuthStatus;
  showExtensions: boolean;
  onClose: () => void;
  onAuthenticated: (token: string, isInitialSetup: boolean) => void;
}

export function OwnerAuthModal({
  open,
  authStatus,
  showExtensions,
  onClose,
  onAuthenticated,
}: OwnerAuthModalProps) {
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (open) {
      setPassword('');
      setConfirmPassword('');
      setErrorMsg('');
    }
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  const isFirstRunSetup = !authStatus.configured;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');

    if (isFirstRunSetup) {
      if (password.length < 8) {
        setErrorMsg('Owner password must be at least 8 characters long.');
        return;
      }
      if (password !== confirmPassword) {
        setErrorMsg('Passwords do not match.');
        return;
      }
    } else if (!password) {
      setErrorMsg('Please enter your owner password.');
      return;
    }

    setSubmitting(true);
    try {
      const result = isFirstRunSetup
        ? await claimOwnerPassword(password)
        : await loginOwner(password);
      onAuthenticated(result.token, isFirstRunSetup);
      setPassword('');
      setConfirmPassword('');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Authentication failed.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-[65] flex items-center justify-center p-4 bg-black/82 backdrop-blur-xs"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={isFirstRunSetup ? 'Set Up Owner Access' : 'Owner Sign-In'}
    >
      <form
        onSubmit={handleSubmit}
        onClick={(e) => e.stopPropagation()}
        className="terminal-frame corner-brackets w-full max-w-md overflow-hidden"
      >
        <header className="flex items-center justify-between border-b border-[var(--border-wire)] bg-[var(--bg-surface)] px-4 py-2.5">
          <div className="flex items-center gap-2">
            <span className="inline-block w-1.5 h-3.5 bg-[var(--accent-primary)]" aria-hidden="true" />
            <span className="text-xs font-semibold tracking-wider text-[var(--text-primary)]">
              {formatHeaderLabel('OWNER_AUTH.EXE', showExtensions)}
            </span>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close owner login modal"
            className="p-1 text-[var(--text-muted)] hover:text-[var(--accent-primary)] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </header>

        <div className="p-5 sm:p-6 space-y-4">
          <div className="flex items-start gap-3">
            <div className="p-2 border border-[var(--border-strong)] bg-[var(--bg-void)] text-[var(--accent-primary)] shrink-0">
              {isFirstRunSetup ? (
                <ShieldCheck className="w-5 h-5" />
              ) : (
                <Lock className="w-5 h-5" />
              )}
            </div>
            <div className="space-y-1">
              <h2 className="font-display text-base font-bold text-[var(--text-primary)] tracking-wide">
                {isFirstRunSetup ? 'Claim Owner Access' : 'Owner Sign-In'}
              </h2>
              <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
                {isFirstRunSetup
                  ? 'Set your private owner password to lock Control Center and all editing tools to you. Visitors will only be able to view the site.'
                  : 'Enter your owner password to unlock Control Center and edit CTF solves, profile details, pages, and theme settings.'}
              </p>
            </div>
          </div>

          {errorMsg && (
            <div className="border border-red-500/70 bg-red-950/40 px-3 py-2 text-xs text-red-200">
              {errorMsg}
            </div>
          )}

          <div className="space-y-3">
            <label className="block space-y-1.5 text-[11px] text-[var(--text-muted)]">
              <span>{isFirstRunSetup ? 'NEW OWNER PASSWORD (MIN 8 CHARS)' : 'OWNER PASSWORD'}</span>
              <input
                type="password"
                autoFocus
                autoComplete={isFirstRunSetup ? 'new-password' : 'current-password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder={isFirstRunSetup ? 'Choose a strong password' : 'Enter password'}
                className="input-wire w-full px-3 py-2.5 text-xs sm:text-sm"
                required
              />
            </label>

            {isFirstRunSetup && (
              <label className="block space-y-1.5 text-[11px] text-[var(--text-muted)]">
                <span>CONFIRM PASSWORD</span>
                <input
                  type="password"
                  autoComplete="new-password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Re-enter password"
                  className="input-wire w-full px-3 py-2.5 text-xs sm:text-sm"
                  required
                />
              </label>
            )}
          </div>

          {isFirstRunSetup && (
            <p className="text-[11px] text-[var(--text-muted)] leading-relaxed border-t border-[var(--border-wire)] pt-3">
              Your password is hashed on the server and cannot be re-claimed afterward. You can also override it anytime via the <code className="text-[var(--accent-primary)]">ADMIN_PASSCODE</code> secret in project settings.
            </p>
          )}
        </div>

        <footer className="flex items-center justify-end gap-2.5 border-t border-[var(--border-wire)] bg-[var(--bg-surface)] px-5 py-3">
          <button
            type="button"
            onClick={onClose}
            className="btn-wire px-4 py-2 text-xs font-semibold cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={submitting}
            className="btn-accent px-5 py-2 text-xs font-semibold tracking-wider cursor-pointer disabled:opacity-50"
          >
            {submitting
              ? 'Verifying...'
              : isFirstRunSetup
                ? 'Set Password & Unlock'
                : 'Unlock Editing'}
          </button>
        </footer>
      </form>
    </div>
  );
}
