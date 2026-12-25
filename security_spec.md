# ESANAD Check Firestore Security Specification

## 1. Data Invariants
1. **Default Deny**: All unmatched paths deny read and write access (`allow read, write: if false`).
2. **PII Isolation**: `users/{userId}` stores email addresses and is strictly readable only by the owning user (`uid == userId`) or a verified admin. Public editorial board profiles live in `editors/{editorId}` with no email or phone fields.
3. **Zero Self-Assigned Privilege**: Regular users creating `users/{userId}` must set `role == 'member'` and cannot modify `role` on update. Only verified admins (or the bootstrapped super admin `esanadmedia@gmail.com` with `email_verified == true`) can write to `admins/{adminId}` or `editors/{editorId}`.
4. **Dossier Visibility Enforcement**: Public `get` and `list` queries on `dossiers` are strictly gated by `resource.data.visibility == 'public'` (or `isEditorialStaff()` / owner). Hidden/unlisted dossiers are never exposed via unauthenticated list scraping.
5. **Immutable Audit Logs**: `adminLogs/{logId}` supports append-only `create` by verified editorial staff where `actorUid == request.auth.uid` and `createdAt == request.time`. `update` and `delete` are forbidden for everyone.
6. **Strict Server Timestamps & Path Hardening**: Every single-document operation validates `isValidId(id)` (`^[a-zA-Z0-9_\-]+$`, max 128 chars), exact key allowlists, string/list size bounds, and `createdAt`/`updatedAt == request.time`.

## 2. The "Dirty Dozen" Attack Payloads (All Must Fail with PERMISSION_DENIED)
1. **Role Self-Elevation on Signup**: `create users/u1` with `{ role: "super_admin", ... }` → DENIED.
2. **Role Self-Elevation on Update**: `update users/u1` changing `role` from `"member"` to `"admin"` → DENIED.
3. **Email Spoofing Admin**: Token with `{ email: "esanadmedia@gmail.com", email_verified: false }` reading `adminLogs` → DENIED.
4. **Cross-User PII Read**: Authenticated user `u2` calling `get users/u1` → DENIED.
5. **Unauthenticated Dossier Create**: Anonymous client calling `create dossiers/d1` → DENIED.
6. **Hidden Dossier List Scraping**: Public visitor listing `dossiers` without `where('visibility', '==', 'public')` → DENIED.
7. **Shadow Ghost Field Injection**: Creating `dossiers/d1` with unexpected field `isVerified: true` → DENIED.
8. **ID Poisoning**: Creating `dossiers/bad$$id!@#` or 200-char doc ID → DENIED.
9. **Spoofed Submission Author**: User `u1` creating `dossiers/d1` with `submittedByUid: "u2"` → DENIED.
10. **Non-Admin Editorial Sign-Off**: Regular member calling `update dossiers/d1` to change `reviewStatus` to `"certified"` → DENIED.
11. **Admin Log Tampering**: Admin calling `update` or `delete` on `adminLogs/log1` → DENIED.
12. **Client-Forged Timestamp**: Creating `settings/site` with `updatedAt: "2020-01-01T00:00:00Z"` instead of server `request.time` → DENIED.
