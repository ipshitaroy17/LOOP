'use server';

import { FieldValue, getFirestore } from 'firebase-admin/firestore';
import { getOptionalFirebaseAdminApp } from '@/lib/firebase/admin';
import { getCurrentFirebaseUser } from '@/lib/firebase/session';

export async function getFollowedCreatorsAction(): Promise<{
  authenticated: boolean;
  followedIds: string[];
}> {
  const user = await getCurrentFirebaseUser();
  if (!user) return { authenticated: false, followedIds: [] };

  const adminApp = getOptionalFirebaseAdminApp();
  if (!adminApp) return { authenticated: true, followedIds: [] };

  try {
    const db = getFirestore(adminApp);
    const doc = await db.collection('users').doc(user.uid).get();
    const followed = doc.data()?.followed_creators;
    return {
      authenticated: true,
      followedIds: Array.isArray(followed) ? (followed as string[]) : [],
    };
  } catch {
    return { authenticated: true, followedIds: [] };
  }
}

export async function toggleFollowCreatorAction(creatorId: string): Promise<{
  success: boolean;
  following?: boolean;
  error?: string;
}> {
  const user = await getCurrentFirebaseUser();
  if (!user) {
    return { success: false, error: 'Please sign in to follow creators.' };
  }

  const adminApp = getOptionalFirebaseAdminApp();
  if (!adminApp) return { success: false, error: 'Database unavailable.' };

  try {
    const db = getFirestore(adminApp);
    const userRef = db.collection('users').doc(user.uid);
    const doc = await userRef.get();
    const current = Array.isArray(doc.data()?.followed_creators)
      ? (doc.data()!.followed_creators as string[])
      : [];
    const alreadyFollowing = current.includes(creatorId);

    await userRef.set(
      {
        followed_creators: alreadyFollowing
          ? FieldValue.arrayRemove(creatorId)
          : FieldValue.arrayUnion(creatorId),
        updated_at: new Date().toISOString(),
      },
      { merge: true }
    );

    return { success: true, following: !alreadyFollowing };
  } catch (err) {
    console.error('[toggleFollowCreatorAction] Firestore error:', err);
    return { success: false, error: 'Failed to update follow status.' };
  }
}
