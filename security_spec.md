# CipherLog Security Specification (Phase 0 TDD)

## 1. Data Invariants
1. **Default-Deny Safety Net**: Every unspecified path in Firestore denies all reads and writes.
2. **Owner-Only Mutations**: Only an authenticated user with `email_verified == true` matching the configured owner email (`elizabethsaddler50@gmail.com`) or listed in `/admins/{uid}` may create, update, or delete `site_config`, `solves`, or `pages`.
3. **Immutable Ownership & Creation Timestamps**: `ownerUid` and `createdAt` cannot be modified after creation; `createdAt` on create and `updatedAt` on create/update must equal `request.time`.
4. **Public Read-Only Catalog**: Visitors (signed out or non-owner signed in) may read only documents explicitly marked `visibility == 'public'` in `solves`, `pages`, `site_config/public`, and `site_config/contact`.
5. **No Self-Assigned Admin Roles**: `/admins/{uid}` denies all client SDK writes.
6. **Strict Schema & Bounds**: Every string field enforces `.size()`, every list enforces `.size()` and checks element type on index `0` when non-empty, every ID matches `^[a-zA-Z0-9_\-]+$`, and `affectedKeys().hasOnly(...)` restricts updates.

## 2. The "Dirty Dozen" Attack Payloads
1. **Unauthenticated Write**: Anonymous visitor tries `setDoc('/solves/s1', validSolve)` -> `PERMISSION_DENIED`.
2. **Non-Owner Signed-In Write**: Random Google user tries `updateDoc('/solves/s1', { title: 'Hacked' })` -> `PERMISSION_DENIED`.
3. **Email Spoofing (`email_verified: false`)**: Caller sets email to `elizabethsaddler50@gmail.com` with `email_verified: false` -> `PERMISSION_DENIED`.
4. **Self-Assigned Admin**: Non-owner tries `setDoc('/admins/attackerUid', { email: 'attacker@x.com' })` -> `PERMISSION_DENIED`.
5. **Shadow / Ghost Field Injection**: Owner sends `{ ...validSolve, isAdmin: true }` -> `PERMISSION_DENIED`.
6. **ID Poisoning**: Owner tries `setDoc('/solves/bad$id;drop', validSolve)` -> `PERMISSION_DENIED`.
7. **Oversized String Exhaustion**: Owner sends `title` of length 500 chars (> 200 max) -> `PERMISSION_DENIED`.
8. **Unbounded Screenshots Array**: Owner sends 12 screenshots (> 6 max) -> `PERMISSION_DENIED`.
9. **Wrong Screenshot Element Type**: Owner sends `screenshots: ['not-a-map']` -> `PERMISSION_DENIED`.
10. **Immutable `ownerUid` Tampering**: Owner tries to change `ownerUid` on update -> `PERMISSION_DENIED`.
11. **Client-Spoofed Timestamp**: Owner sends `createdAt: new Date(2020, 0, 1)` instead of `serverTimestamp()` -> `PERMISSION_DENIED`.
12. **Blanket List Query Bypass**: Visitor queries `/solves` without `where('visibility', '==', 'public')` -> `PERMISSION_DENIED`.
