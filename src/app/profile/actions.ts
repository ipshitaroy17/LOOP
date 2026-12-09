'use server';

import { getFirestore } from 'firebase-admin/firestore';
import { getOptionalFirebaseAdminApp } from '@/lib/firebase/admin';
import {
  getCurrentFirebaseUser,
  getOrCreateFirebaseUserProfile,
} from '@/lib/firebase/session';

export interface UserProfileViewData {
  authenticated: boolean;
  displayName: string;
  email: string;
  bio: string;
  experienceLevel: string;
  stats: {
    completedCount: number;
    inProgressCount: number;
    savedCount: number;
    yarnCount: number;
    hookCount: number;
  };
}

export async function getUserProfileDataAction(): Promise<UserProfileViewData> {
  const user = await getCurrentFirebaseUser();
  if (!user) {
    return {
      authenticated: false,
      displayName: 'Crochet Learner',
      email: '',
      bio: 'Sign in to save and track your crochet journey.',
      experienceLevel: 'Beginner',
      stats: {
        completedCount: 0,
        inProgressCount: 0,
        savedCount: 0,
        yarnCount: 0,
        hookCount: 0,
      },
    };
  }

  const profile = await getOrCreateFirebaseUserProfile(user.uid, {
    displayName: typeof user.name === 'string' ? user.name : null,
    email: user.email ?? null,
  });

  const adminApp = getOptionalFirebaseAdminApp();
  if (!adminApp) {
    return {
      authenticated: true,
      displayName: profile?.display_name || 'Crochet Learner',
      email: profile?.email || user.email || '',
      bio: '',
      experienceLevel: profile?.experience_level || 'Beginner',
      stats: {
        completedCount: 0,
        inProgressCount: 0,
        savedCount: 0,
        yarnCount: 0,
        hookCount: 0,
      },
    };
  }

  const db = getFirestore(adminApp);
  const [userDoc, projectsSnap, yarnSnap, hookSnap] = await Promise.all([
    db.collection('users').doc(user.uid).get(),
    db.collection('user_projects').where('user_id', '==', user.uid).get(),
    db.collection('user_yarn').where('user_id', '==', user.uid).get(),
    db.collection('user_hooks').where('user_id', '==', user.uid).get(),
  ]);

  let completedCount = 0;
  let inProgressCount = 0;
  let savedCount = 0;

  for (const doc of projectsSnap.docs) {
    const status = doc.data()?.status;
    if (status === 'completed') completedCount++;
    else if (status === 'in_progress') inProgressCount++;
    else savedCount++;
  }

  const userData = userDoc.data() ?? {};

  return {
    authenticated: true,
    displayName:
      (typeof userData.display_name === 'string' && userData.display_name) ||
      profile?.display_name ||
      user.email?.split('@')[0] ||
      'Crochet Learner',
    email: user.email || '',
    bio: typeof userData.bio === 'string' ? userData.bio : '',
    experienceLevel:
      typeof userData.experience_level === 'string'
        ? userData.experience_level
        : 'beginner',
    stats: {
      completedCount,
      inProgressCount,
      savedCount,
      yarnCount: yarnSnap.size,
      hookCount: hookSnap.size,
    },
  };
}

export async function updateUserProfileAction(input: {
  displayName?: string;
  bio?: string;
}): Promise<{ success: boolean; error?: string }> {
  const user = await getCurrentFirebaseUser();
  if (!user) {
    return { success: false, error: 'You must be signed in to update your profile.' };
  }

  const adminApp = getOptionalFirebaseAdminApp();
  if (!adminApp) {
    return { success: false, error: 'Database unavailable.' };
  }

  const updates: Record<string, unknown> = {
    updated_at: new Date().toISOString(),
  };

  if (typeof input.displayName === 'string' && input.displayName.trim()) {
    updates.display_name = input.displayName.trim().slice(0, 50);
  }
  if (typeof input.bio === 'string') {
    updates.bio = input.bio.trim().slice(0, 200);
  }

  try {
    const db = getFirestore(adminApp);
    await db.collection('users').doc(user.uid).set(updates, { merge: true });
    return { success: true };
  } catch (err) {
    console.error('[updateUserProfileAction] Firestore error:', err);
    return { success: false, error: 'Failed to update profile.' };
  }
}
