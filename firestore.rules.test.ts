// Dirty Dozen Security Rule Verification Matrix for GIO.S Firestore Rules
// Validates expected PERMISSION_DENIED outcomes against firestore.rules invariants.

export interface DirtyDozenCase {
  id: number;
  collection: string;
  operation: 'get' | 'list' | 'create' | 'update' | 'delete';
  expected: 'PERMISSION_DENIED';
  description: string;
  payload: Record<string, unknown>;
}

export const DIRTY_DOZEN_CASES: DirtyDozenCase[] = [
  {
    id: 1,
    collection: 'userProfiles/usr_1',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    description: 'Reject unauthenticated profile write',
    payload: { userId: 'usr_1', username: 'test', displayName: 'Test' },
  },
  {
    id: 2,
    collection: 'userProfiles/other_uid',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    description: 'Reject profile creation for another UID',
    payload: { userId: 'other_uid', username: 'spoof', displayName: 'Spoof' },
  },
  {
    id: 3,
    collection: 'userProfiles/self_uid',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    description: 'Reject write when email_verified is false',
    payload: { userId: 'self_uid', username: 'unverified', displayName: 'Unverified' },
  },
  {
    id: 4,
    collection: 'userProfiles/self_uid',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    description: 'Reject shadow field injection (isAdmin: true)',
    payload: { userId: 'self_uid', username: 'alice', displayName: 'Alice', isAdmin: true },
  },
  {
    id: 5,
    collection: 'usersPrivate/other_uid',
    operation: 'get',
    expected: 'PERMISSION_DENIED',
    description: 'Reject reading another user PII document',
    payload: {},
  },
  {
    id: 6,
    collection: 'usernames/aziz.kadyrov',
    operation: 'update',
    expected: 'PERMISSION_DENIED',
    description: 'Reject overwriting another user username claim',
    payload: { username: 'aziz.kadyrov', ownerId: 'attacker_uid' },
  },
  {
    id: 7,
    collection: 'sponsorNotes/note_1',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    description: 'Reject oversized noteText (> 1000 chars)',
    payload: { ownerId: 'self_uid', noteText: 'x'.repeat(1500) },
  },
  {
    id: 8,
    collection: 'userBookmarks/' + 'a'.repeat(200),
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    description: 'Reject poisoned document ID exceeding 128 chars',
    payload: { userId: 'self_uid', videoId: 'vid_1' },
  },
  {
    id: 9,
    collection: 'userBookmarks/self_vid_1',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    description: 'Reject forged client timestamp not equal to request.time',
    payload: { userId: 'self_uid', videoId: 'vid_1', createdAt: '2020-01-01T00:00:00Z' },
  },
  {
    id: 10,
    collection: 'userBookmarks',
    operation: 'list',
    expected: 'PERMISSION_DENIED',
    description: 'Reject unfiltered list query without userId == auth.uid',
    payload: {},
  },
  {
    id: 11,
    collection: 'sponsorNotes/note_1',
    operation: 'update',
    expected: 'PERMISSION_DENIED',
    description: 'Reject mutating immutable ownerId or createdAt',
    payload: { ownerId: 'another_uid' },
  },
  {
    id: 12,
    collection: 'sponsorNotes/note_archived',
    operation: 'update',
    expected: 'PERMISSION_DENIED',
    description: 'Reject non-admin update once status reaches archived',
    payload: { status: 'draft', noteText: 'Reopened' },
  },
];
