/**
 * Security rules specification test cases for CipherLog (reference suite).
 * Covers the "Dirty Dozen" adversarial payloads defined in security_spec.md.
 * Run with @firebase/rules-unit-testing against the Firestore emulator.
 */

export const DIRTY_DOZEN_CASES = [
  { id: 1, name: 'Unauthenticated write to /solves/s1', expected: 'PERMISSION_DENIED' },
  { id: 2, name: 'Non-owner signed-in update to /solves/s1', expected: 'PERMISSION_DENIED' },
  { id: 3, name: 'Unverified owner email spoofing (email_verified: false)', expected: 'PERMISSION_DENIED' },
  { id: 4, name: 'Self-assigned admin write to /admins/{uid}', expected: 'PERMISSION_DENIED' },
  { id: 5, name: 'Shadow/ghost field injection (isAdmin: true)', expected: 'PERMISSION_DENIED' },
  { id: 6, name: 'ID poisoning (/solves/bad$id;drop)', expected: 'PERMISSION_DENIED' },
  { id: 7, name: 'Oversized title string (> 200 chars)', expected: 'PERMISSION_DENIED' },
  { id: 8, name: 'Unbounded screenshots list (> 6 items)', expected: 'PERMISSION_DENIED' },
  { id: 9, name: 'Wrong element type in screenshots array', expected: 'PERMISSION_DENIED' },
  { id: 10, name: 'Immutable ownerUid tamper on update', expected: 'PERMISSION_DENIED' },
  { id: 11, name: 'Client-spoofed createdAt timestamp', expected: 'PERMISSION_DENIED' },
  { id: 12, name: 'Unscoped list query on /solves without visibility filter', expected: 'PERMISSION_DENIED' },
] as const;
