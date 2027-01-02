import React, { useEffect, useState } from 'react';
import { signInWithPopup, signOut, type User } from 'firebase/auth';
import { Lock, LogOut, ShieldCheck, X } from 'lucide-react';
import { auth, googleProvider, OWNER_EMAIL } from '../firebase';
import { formatHeaderLabel } from '../utils/formatLabel';

interface OwnerAuthModalProps {
  open: boolean;
  currentUser: User | null;
  isOwner: boolean;
  showExtensions: boolean;
  onClose: () => void;
  onSignedIn: (user: User) => void;
  onSignedOut: () => void;
}

export function OwnerAuthModal({
  open,
  currentUser,
  isOwner,
  showExtensions,
  onClose,
  onSignedIn,
  onSignedOut,
}: OwnerAuthModalProps) {
  const [errorMsg, setErrorMsg] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (open) setErrorMsg('');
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

  const handleGoogleSignIn = async () => {
    setErrorMsg('');
    setSubmitting(true);
    try {
      const cred = await signInWithPopup(auth, googleProvider);
      onSignedIn(cred.user);
    } catch (err) {
      const code = (err as { code?: string })?.code ?? '';
      if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') {
        setErrorMsg('Sign-in popup was closed before completing.');
      } else {
        setErrorMsg(err instanceof Error ? err.message : 'Google sign-in failed.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleSignOut = async () => {
    setSubmitting(true);
    try {
      await signOut(auth);
      onSignedOut();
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
      aria-label="Owner Sign-In"
    >
      <div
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
            aria-label="Close sign-in modal"
            className="p-1 text-[var(--text-muted)] hover:text-[var(--accent-primary)] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </header>

        <div className="p-5 sm:p-6 space-y-5">
          <div className="flex items-start gap-3">
            <div className="p-2 border border-[var(--border-strong)] bg-[var(--bg-void)] text-[var(--accent-primary)] shrink-0">
              {isOwner ? (
                <ShieldCheck className="w-5 h-5" />
              ) : (
                <Lock className="w-5 h-5" />
              )}
            </div>
            <div className="space-y-1">
              <h2 className="font-display text-base font-bold text-[var(--text-primary)] tracking-wide">
                {currentUser && !isOwner
                  ? 'Read-Only Account'
                  : 'Owner Sign-In'}
              </h2>
              <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
                {currentUser && !isOwner
                  ? `You are signed in as ${currentUser.email ?? 'another account'}. Only the verified owner account (${OWNER_EMAIL}) can access Control Center and edit this site.`
                  : `Sign in with Google using the owner account (${OWNER_EMAIL}) to unlock Control Center and edit CTF solves, profile details, pages, and theme settings.`}
              </p>
            </div>
          </div>

          {errorMsg && (
            <div className="border border-red-500/70 bg-red-950/40 px-3 py-2 text-xs text-red-200">
              {errorMsg}
            </div>
          )}

          <div className="space-y-2.5">
            {currentUser ? (
              <>
                <button
                  type="button"
                  disabled={submitting}
                  onClick={handleGoogleSignIn}
                  className="btn-accent w-full px-4 py-2.5 text-xs font-semibold tracking-wider cursor-pointer disabled:opacity-50"
                >
                  {submitting ? 'Opening Google...' : 'Switch Google Account'}
                </button>
                <button
                  type="button"
                  disabled={submitting}
                  onClick={handleSignOut}
                  className="btn-wire w-full inline-flex items-center justify-center gap-1.5 px-4 py-2 text-xs font-semibold cursor-pointer disabled:opacity-50"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  <span>Sign Out</span>
                </button>
              </>
            ) : (
              <button
                type="button"
                disabled={submitting}
                onClick={handleGoogleSignIn}
                className="btn-accent w-full px-4 py-2.5 text-xs font-semibold tracking-wider cursor-pointer disabled:opacity-50"
              >
                {submitting ? 'Signing in...' : 'Continue with Google'}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
