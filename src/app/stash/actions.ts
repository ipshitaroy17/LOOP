'use server';

import { getFirestore } from 'firebase-admin/firestore';
import { getOptionalFirebaseAdminApp } from '@/lib/firebase/admin';
import { getCurrentFirebaseUser } from '@/lib/firebase/session';
import type { UserHook, UserYarn, YarnWeight } from '@/lib/firebase/types';

const ALLOWED_WEIGHTS = new Set<YarnWeight>([
  'lace',
  'fingering',
  'sport',
  'dk',
  'worsted',
  'aran',
  'bulky',
  'super_bulky',
]);

const HEX_COLOR_RE = /^#[0-9A-Fa-f]{6}$/;

export async function getStashDataAction(): Promise<{
  authenticated: boolean;
  yarns: UserYarn[];
  hooks: UserHook[];
  error?: string;
}> {
  const user = await getCurrentFirebaseUser();
  if (!user) {
    return { authenticated: false, yarns: [], hooks: [] };
  }

  const adminApp = getOptionalFirebaseAdminApp();
  if (!adminApp) {
    return {
      authenticated: true,
      yarns: [],
      hooks: [],
      error: 'Database service unavailable.',
    };
  }

  try {
    const db = getFirestore(adminApp);
    const [yarnSnap, hookSnap] = await Promise.all([
      db
        .collection('user_yarn')
        .where('user_id', '==', user.uid)
        .get(),
      db
        .collection('user_hooks')
        .where('user_id', '==', user.uid)
        .get(),
    ]);

    const yarns: UserYarn[] = yarnSnap.docs
      .map((doc) => {
        const d = doc.data();
        return {
          id: doc.id,
          user_id: String(d.user_id),
          name: String(d.name || ''),
          color: typeof d.color === 'string' ? d.color : null,
          weight: (d.weight as YarnWeight | null) ?? null,
          yardage: typeof d.yardage === 'number' ? d.yardage : 0,
          created_at: String(d.created_at || ''),
          updated_at: String(d.updated_at || ''),
        };
      })
      .sort((a, b) => b.created_at.localeCompare(a.created_at));

    const hooks: UserHook[] = hookSnap.docs
      .map((doc) => {
        const d = doc.data();
        return {
          id: doc.id,
          user_id: String(d.user_id),
          size: String(d.size || ''),
          created_at: String(d.created_at || ''),
        };
      })
      .sort((a, b) => a.created_at.localeCompare(b.created_at));

    return { authenticated: true, yarns, hooks };
  } catch (err) {
    console.error('[getStashDataAction] Firestore error:', err);
    return {
      authenticated: true,
      yarns: [],
      hooks: [],
      error: 'Unable to load stash from Firestore.',
    };
  }
}

export async function addYarnAction(input: {
  name: string;
  color?: string | null;
  weight?: string | null;
  yardage: number;
}): Promise<{ success: boolean; yarn?: UserYarn; error?: string }> {
  const user = await getCurrentFirebaseUser();
  if (!user) {
    return { success: false, error: 'Please log in to save yarn to your stash.' };
  }

  const name = input.name.trim();
  if (name.length < 1 || name.length > 80) {
    return { success: false, error: 'Yarn name must be between 1 and 80 characters.' };
  }

  const color = input.color?.trim() || null;
  if (color && !HEX_COLOR_RE.test(color)) {
    return { success: false, error: 'Invalid hex color format.' };
  }

  const normalizedWeight = input.weight?.trim().toLowerCase().replace(/\s+/g, '_') || null;
  const weight =
    normalizedWeight && ALLOWED_WEIGHTS.has(normalizedWeight as YarnWeight)
      ? (normalizedWeight as YarnWeight)
      : null;

  const yardage = Math.max(0, Math.floor(Number(input.yardage) || 0));

  const adminApp = getOptionalFirebaseAdminApp();
  if (!adminApp) {
    return { success: false, error: 'Database service unavailable.' };
  }

  try {
    const db = getFirestore(adminApp);
    const now = new Date().toISOString();
    const docRef = db.collection('user_yarn').doc();
    const payload = {
      user_id: user.uid,
      name,
      color,
      weight,
      yardage,
      created_at: now,
      updated_at: now,
    };
    await docRef.set(payload);

    return {
      success: true,
      yarn: { id: docRef.id, ...payload },
    };
  } catch (err) {
    console.error('[addYarnAction] Firestore error:', err);
    return { success: false, error: 'Failed to save yarn.' };
  }
}

export async function deleteYarnAction(
  yarnId: string
): Promise<{ success: boolean; error?: string }> {
  const user = await getCurrentFirebaseUser();
  if (!user) return { success: false, error: 'Authentication required.' };

  const adminApp = getOptionalFirebaseAdminApp();
  if (!adminApp) return { success: false, error: 'Database unavailable.' };

  try {
    const db = getFirestore(adminApp);
    const docRef = db.collection('user_yarn').doc(yarnId);
    const snap = await docRef.get();
    if (!snap.exists) return { success: true };
    if (snap.data()?.user_id !== user.uid) {
      return { success: false, error: 'Not authorized to delete this yarn.' };
    }
    await docRef.delete();
    return { success: true };
  } catch {
    return { success: false, error: 'Failed to delete yarn.' };
  }
}

export async function addHookAction(
  rawSize: string
): Promise<{ success: boolean; hook?: UserHook; error?: string }> {
  const user = await getCurrentFirebaseUser();
  if (!user) {
    return { success: false, error: 'Please log in to save hooks to your stash.' };
  }

  const size = rawSize.trim();
  if (size.length < 1 || size.length > 20) {
    return { success: false, error: 'Hook size must be between 1 and 20 characters.' };
  }

  const adminApp = getOptionalFirebaseAdminApp();
  if (!adminApp) return { success: false, error: 'Database unavailable.' };

  try {
    const db = getFirestore(adminApp);
    const safeKey = size.toLowerCase().replace(/[^a-z0-9._-]+/g, '_');
    const docId = `${user.uid}__${safeKey}`;
    const docRef = db.collection('user_hooks').doc(docId);
    const existing = await docRef.get();
    if (existing.exists) {
      return { success: false, error: 'You already have that hook size in your stash.' };
    }

    const now = new Date().toISOString();
    const payload = {
      user_id: user.uid,
      size,
      created_at: now,
    };
    await docRef.set(payload);

    return {
      success: true,
      hook: { id: docId, ...payload },
    };
  } catch (err) {
    console.error('[addHookAction] Firestore error:', err);
    return { success: false, error: 'Failed to save hook.' };
  }
}

export async function deleteHookAction(
  hookId: string
): Promise<{ success: boolean; error?: string }> {
  const user = await getCurrentFirebaseUser();
  if (!user) return { success: false, error: 'Authentication required.' };

  const adminApp = getOptionalFirebaseAdminApp();
  if (!adminApp) return { success: false, error: 'Database unavailable.' };

  try {
    const db = getFirestore(adminApp);
    const docRef = db.collection('user_hooks').doc(hookId);
    const snap = await docRef.get();
    if (!snap.exists) return { success: true };
    if (snap.data()?.user_id !== user.uid) {
      return { success: false, error: 'Not authorized to delete this hook.' };
    }
    await docRef.delete();
    return { success: true };
  } catch {
    return { success: false, error: 'Failed to delete hook.' };
  }
}
