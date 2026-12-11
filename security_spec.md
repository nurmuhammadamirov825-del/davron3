# Security Specification — Navbatchilik va Reja Paneli

## 1. Data Invariants
1. **Unit Ownership & Membership Gate**: Every shift, daily task, notice, and personnel roster record belongs to a parent `Unit` (`/units/{unitId}`). Access to subcollections requires the caller to be authenticated, email-verified, and either the unit's `ownerId`, a registered member in `/units/{unitId}/members/{uid}`, or a verified admin.
2. **Identity Integrity**: `createdBy`, `authorId`, `ownerId`, and `uid` fields must strictly match `request.auth.uid` on document creation and remain immutable on update.
3. **Temporal Integrity**: `createdAt` and `updatedAt` must equal `request.time` on creation; `createdAt` is immutable and `updatedAt` must equal `request.time` on update.
4. **Path-Field Synchronization**: Subcollection documents must have `unitId == unitId` matching their parent path parameter.
5. **Terminal State Locking**: Once a shift reaches `'yakunlangan'` or a task reaches `'bajarildi'`, non-commander/non-admin users cannot reopen or modify it.
6. **No Shadow Fields or Unbounded Strings**: Every write validates exact key allowlists (`hasAll` + `hasOnly` on create, `affectedKeys().hasOnly(...)` on update) and explicit `.size()` bounds on every string.
7. **PII Isolation**: User preference profiles (`/users/{userId}`) are readable and writable strictly by the owner (`request.auth.uid == userId`) or verified admin. No citizen PII (passports, JSHSHIR, addresses) is modeled anywhere.

## 2. The "Dirty Dozen" Adversarial Payloads
1. **Identity Spoofing on Unit Creation**: `{ name: "Unit X", code: "U-1", departmentType: "IIB", ownerId: "attacker_uid", createdAt: serverTimestamp, updatedAt: serverTimestamp }` -> `PERMISSION_DENIED` (`ownerId != request.auth.uid`).
2. **Shadow Field Injection on Shift Creation**: Adding `isVerified: true` or `adminOverride: true` to a valid shift payload -> `PERMISSION_DENIED` (`hasOnly` rejects extra key).
3. **Unverified Email Bypass**: Admin email `bahromibragimov09@gmail.com` with `email_verified: false` attempting admin read/write -> `PERMISSION_DENIED` (`email_verified == true` required).
4. **ID Poisoning**: Creating `/units/bad$id/shifts/abc` or a 500-char document ID -> `PERMISSION_DENIED` (`isValidId()` rejects).
5. **Orphaned Subcollection Write**: Creating a shift under `/units/nonexistent_unit/shifts/s1` -> `PERMISSION_DENIED` (`exists()` / `get()` on parent fails).
6. **Cross-Unit Path Mismatch**: Creating `/units/unitA/tasks/t1` with `data.unitId = "unitB"` -> `PERMISSION_DENIED` (`data.unitId == unitId` check fails).
7. **Self-Assigned Commander Escalation**: Non-owner writing `/units/unitA/members/{theirUid}` with `role: "commander"` -> `PERMISSION_DENIED` (only unit owner or admin can add/promote members).
8. **Terminal Task Reopening by Non-Commander**: Regular member updating a task whose existing `status == "bajarildi"` back to `"jarayonda"` -> `PERMISSION_DENIED` (terminal state lock).
9. **Immutable Field Mutation**: Updating `createdAt` or `createdBy` on an existing task or shift -> `PERMISSION_DENIED`.
10. **Client-Forged Timestamp**: Creating a notice with `createdAt` set to a past ISO/Timestamp instead of `request.time` -> `PERMISSION_DENIED`.
11. **Denial-of-Wallet Oversized String**: Creating a notice with `content` of 5,000 characters (> 1000 max) -> `PERMISSION_DENIED`.
12. **Blanket List / Cross-User Profile Read**: User A attempting `get` or `list` on `/users/userB` or listing `/units` owned by User B -> `PERMISSION_DENIED`.
