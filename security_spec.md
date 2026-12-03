# GIO.S Firestore Security Specification (Phase 0)

## 1. Data Invariants
1. **Identity Isolation**: A user can only write `/userProfiles/{userId}` and `/usersPrivate/{userId}` when `request.auth.uid == userId` and `request.auth.token.email_verified == true`.
2. **PII Separation**: Email addresses are stored exclusively in `/usersPrivate/{userId}`, readable only by the owner or verified admin.
3. **Unique Username Integrity**: `/usernames/{username}` enforces `ownerId == request.auth.uid` on create and forbids overwriting an existing claim owned by a different user.
4. **Bookmark & Note Ownership**: `/userBookmarks/{bookmarkId}` and `/sponsorNotes/{noteId}` enforce `resource.data.userId == request.auth.uid` (or `ownerId == request.auth.uid`) on `get`, `list`, `update`, and `delete`.
5. **Temporal & Immutable Integrity**: `createdAt` and `ownerId`/`userId` are immutable after creation; `createdAt` and `updatedAt` must equal `request.time`.
6. **Terminal State Locking**: Once a `sponsorNotes` document transitions to `status: 'archived'`, non-admin clients cannot mutate it further.

## 2. The Dirty Dozen Adversarial Payloads
1. Unauthenticated read/write to `/userProfiles/user1`.
2. Verified user creating `/userProfiles/otherUser` with spoofed `userId`.
3. Unverified email user (`email_verified: false`) writing to `/userProfiles/{uid}`.
4. Shadow field injection (`isAdmin: true`, `role: 'admin'`) in `/userProfiles/{uid}`.
5. Reading `/usersPrivate/{otherUid}` as a non-owner non-admin user.
6. Stealing an existing `/usernames/aziz.kadyrov` claim owned by another UID.
7. Oversized `bio` (> 240 chars) or `noteText` (> 1000 chars) Denial-of-Wallet payload.
8. Poisoned path ID (> 128 chars or invalid characters) on `/userBookmarks/{id}`.
9. Forging client-controlled past/future `createdAt` timestamp instead of `request.time`.
10. Blanket `list` query on `/userBookmarks` or `/sponsorNotes` without `where('userId' / 'ownerId', '==', uid)`.
11. Mutating `userId` or `createdAt` during an `update` on `/userBookmarks/{id}` or `/sponsorNotes/{id}`.
12. Modifying a `sponsorNotes` record whose `status` is already `'archived'`.
