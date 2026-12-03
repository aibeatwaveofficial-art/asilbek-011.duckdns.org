import type { User } from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  type Unsubscribe,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from './firebase';

export interface FirestoreBookmark {
  id: string;
  userId: string;
  videoId: string;
  title: string;
  authorUsername: string;
}

export interface FirestoreSponsorNote {
  id: string;
  ownerId: string;
  campaignId: string;
  brandName: string;
  status: 'draft' | 'sent' | 'approved' | 'archived';
  noteText: string;
}

function sanitizeId(raw: string): string {
  return raw.replace(/[^a-zA-Z0-9_\-]/g, '_').slice(0, 128);
}

function sanitizeUsername(raw: string): string {
  const cleaned = raw.toLowerCase().replace(/[^a-z0-9_.]/g, '_').slice(0, 24);
  return cleaned.length >= 3 ? cleaned : `user_${cleaned}`.slice(0, 24);
}

export async function ensureFirebaseUserDocs(user: User, preferredUsername?: string): Promise<void> {
  if (!user.emailVerified || !user.email) return;
  const uid = sanitizeId(user.uid);
  const profilePath = `userProfiles/${uid}`;
  const privatePath = `usersPrivate/${uid}`;

  try {
    const profileRef = doc(db, 'userProfiles', uid);
    const snap = await getDoc(profileRef);
    const baseName = preferredUsername
      ? sanitizeUsername(preferredUsername)
      : sanitizeUsername((user.email.split('@')[0] || 'creator') + '_' + uid.slice(0, 4));
    const displayName = (user.displayName || baseName).slice(0, 80);

    if (!snap.exists()) {
      await setDoc(profileRef, {
        userId: uid,
        username: baseName,
        displayName,
        bio: 'GIO.S creator',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else if (preferredUsername && snap.data()?.username !== baseName) {
      await updateDoc(profileRef, {
        username: baseName,
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, profilePath);
  }

  try {
    const privateRef = doc(db, 'usersPrivate', uid);
    const privSnap = await getDoc(privateRef);
    if (!privSnap.exists()) {
      await setDoc(privateRef, {
        userId: uid,
        email: user.email.slice(0, 255),
        updatedAt: serverTimestamp(),
      });
    } else {
      await updateDoc(privateRef, {
        email: user.email.slice(0, 255),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, privatePath);
  }
}

export async function updateFirestoreUsername(rawUid: string, nextUsername: string): Promise<void> {
  const uid = sanitizeId(rawUid);
  const profilePath = `userProfiles/${uid}`;
  try {
    const profileRef = doc(db, 'userProfiles', uid);
    const snap = await getDoc(profileRef);
    if (!snap.exists()) return;
    await updateDoc(profileRef, {
      username: sanitizeUsername(nextUsername),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, profilePath);
  }
}

export function subscribeBookmarks(
  userId: string,
  onData: (items: FirestoreBookmark[]) => void,
  onError?: (err: Error) => void,
): Unsubscribe {
  const path = 'userBookmarks';
  const q = query(collection(db, path), where('userId', '==', userId));
  return onSnapshot(
    q,
    (snapshot) => {
      const items: FirestoreBookmark[] = snapshot.docs.map((d) => {
        const data = d.data();
        return {
          id: d.id,
          userId: String(data.userId || ''),
          videoId: String(data.videoId || ''),
          title: String(data.title || ''),
          authorUsername: String(data.authorUsername || ''),
        };
      });
      onData(items);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.GET, path);
      } catch (wrapped) {
        onError?.(wrapped as Error);
      }
    },
  );
}

export async function toggleFirestoreBookmark(
  userId: string,
  video: { video_id: string; title: string; author_username: string },
  currentlySaved: boolean,
): Promise<boolean> {
  const docId = sanitizeId(`${userId}_${video.video_id}`);
  const path = `userBookmarks/${docId}`;
  const ref = doc(db, 'userBookmarks', docId);
  try {
    if (currentlySaved) {
      await deleteDoc(ref);
      return false;
    }
    await setDoc(ref, {
      userId,
      videoId: sanitizeId(video.video_id),
      title: video.title.trim().slice(0, 180) || 'Untitled',
      authorUsername: video.author_username.trim().slice(0, 32) || 'creator',
      createdAt: serverTimestamp(),
    });
    return true;
  } catch (error) {
    handleFirestoreError(error, currentlySaved ? OperationType.DELETE : OperationType.CREATE, path);
  }
}

export function subscribeSponsorNotes(
  ownerId: string,
  onData: (notes: FirestoreSponsorNote[]) => void,
  onError?: (err: Error) => void,
): Unsubscribe {
  const path = 'sponsorNotes';
  const q = query(collection(db, path), where('ownerId', '==', ownerId));
  return onSnapshot(
    q,
    (snapshot) => {
      const notes: FirestoreSponsorNote[] = snapshot.docs.map((d) => {
        const data = d.data();
        return {
          id: d.id,
          ownerId: String(data.ownerId || ''),
          campaignId: String(data.campaignId || ''),
          brandName: String(data.brandName || ''),
          status: (data.status as FirestoreSponsorNote['status']) || 'draft',
          noteText: String(data.noteText || ''),
        };
      });
      onData(notes);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.GET, path);
      } catch (wrapped) {
        onError?.(wrapped as Error);
      }
    },
  );
}

export async function createFirestoreSponsorNote(
  ownerId: string,
  input: { campaignId: string; brandName: string; noteText: string },
): Promise<void> {
  const noteId = sanitizeId(`note_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`);
  const path = `sponsorNotes/${noteId}`;
  try {
    await setDoc(doc(db, 'sponsorNotes', noteId), {
      ownerId,
      campaignId: sanitizeId(input.campaignId),
      brandName: input.brandName.trim().slice(0, 80) || 'Sponsor',
      status: 'draft',
      noteText: input.noteText.trim().slice(0, 1000),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateFirestoreSponsorNoteStatus(
  note: FirestoreSponsorNote,
  status: FirestoreSponsorNote['status'],
): Promise<void> {
  const path = `sponsorNotes/${note.id}`;
  try {
    await updateDoc(doc(db, 'sponsorNotes', note.id), {
      status,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteFirestoreSponsorNote(noteId: string): Promise<void> {
  const path = `sponsorNotes/${noteId}`;
  try {
    await deleteDoc(doc(db, 'sponsorNotes', noteId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}
