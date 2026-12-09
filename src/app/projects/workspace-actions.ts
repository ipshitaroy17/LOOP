'use server';

import { getFirestore } from 'firebase-admin/firestore';
import { getOptionalFirebaseAdminApp } from '@/lib/firebase/admin';
import { getCurrentFirebaseUser } from '@/lib/firebase/session';
import type { CounterName } from '@/lib/firebase/types';

const VALID_COUNTERS = new Set<CounterName>(['rows', 'stitches', 'repeats']);

export async function getProjectWorkspaceStateAction(projectId: string): Promise<{
  authenticated: boolean;
  counters: Record<CounterName, number>;
  notes: string;
}> {
  const empty = {
    authenticated: false,
    counters: { rows: 0, stitches: 0, repeats: 0 },
    notes: '',
  };

  if (!projectId) return empty;
  const user = await getCurrentFirebaseUser();
  if (!user) return empty;

  const adminApp = getOptionalFirebaseAdminApp();
  if (!adminApp) return { ...empty, authenticated: true };

  try {
    const db = getFirestore(adminApp);
    const [countersSnap, progressSnap] = await Promise.all([
      db
        .collection('project_counters')
        .where('user_id', '==', user.uid)
        .where('project_id', '==', projectId)
        .get(),
      db
        .collection('learning_progress')
        .doc(`${user.uid}__${projectId}`)
        .get(),
    ]);

    const counters: Record<CounterName, number> = {
      rows: 0,
      stitches: 0,
      repeats: 0,
    };

    for (const doc of countersSnap.docs) {
      const d = doc.data();
      const name = d.name as CounterName;
      if (VALID_COUNTERS.has(name) && typeof d.value === 'number') {
        counters[name] = Math.max(0, d.value);
      }
    }

    const notes =
      progressSnap.exists && typeof progressSnap.data()?.notes === 'string'
        ? progressSnap.data()!.notes
        : '';

    return { authenticated: true, counters, notes };
  } catch (err) {
    console.error('[getProjectWorkspaceStateAction] Firestore error:', err);
    return { ...empty, authenticated: true };
  }
}

export async function saveProjectCounterAction(input: {
  projectId: string;
  name: CounterName;
  value: number;
}): Promise<{ success: boolean; error?: string }> {
  const user = await getCurrentFirebaseUser();
  if (!user) return { success: false, error: 'Authentication required.' };
  if (!input.projectId || !VALID_COUNTERS.has(input.name)) {
    return { success: false, error: 'Invalid counter parameters.' };
  }

  const adminApp = getOptionalFirebaseAdminApp();
  if (!adminApp) return { success: false, error: 'Database unavailable.' };

  try {
    const db = getFirestore(adminApp);
    const docId = `${user.uid}__${input.projectId}__${input.name}`;
    const value = Math.max(0, Math.floor(Number(input.value) || 0));

    await db.collection('project_counters').doc(docId).set(
      {
        user_id: user.uid,
        project_id: input.projectId,
        name: input.name,
        value,
        updated_at: new Date().toISOString(),
      },
      { merge: true }
    );

    return { success: true };
  } catch (err) {
    console.error('[saveProjectCounterAction] Firestore error:', err);
    return { success: false, error: 'Failed to save counter.' };
  }
}

export async function resetProjectCountersAction(
  projectId: string
): Promise<{ success: boolean }> {
  const user = await getCurrentFirebaseUser();
  if (!user || !projectId) return { success: false };

  const adminApp = getOptionalFirebaseAdminApp();
  if (!adminApp) return { success: false };

  try {
    const db = getFirestore(adminApp);
    const now = new Date().toISOString();
    const batch = db.batch();
    for (const name of VALID_COUNTERS) {
      const ref = db.collection('project_counters').doc(`${user.uid}__${projectId}__${name}`);
      batch.set(
        ref,
        {
          user_id: user.uid,
          project_id: projectId,
          name,
          value: 0,
          updated_at: now,
        },
        { merge: true }
      );
    }
    await batch.commit();
    return { success: true };
  } catch {
    return { success: false };
  }
}

export async function saveProjectNotesAction(input: {
  projectId: string;
  notes: string;
}): Promise<{ success: boolean; error?: string }> {
  const user = await getCurrentFirebaseUser();
  if (!user) return { success: false, error: 'Authentication required.' };
  if (!input.projectId) return { success: false, error: 'Project ID required.' };

  const adminApp = getOptionalFirebaseAdminApp();
  if (!adminApp) return { success: false, error: 'Database unavailable.' };

  try {
    const db = getFirestore(adminApp);
    const docId = `${user.uid}__${input.projectId}`;
    await db
      .collection('learning_progress')
      .doc(docId)
      .set(
        {
          user_id: user.uid,
          project_id: input.projectId,
          notes: input.notes.slice(0, 5000),
          updated_at: new Date().toISOString(),
        },
        { merge: true }
      );
    return { success: true };
  } catch (err) {
    console.error('[saveProjectNotesAction] Firestore error:', err);
    return { success: false, error: 'Failed to save notes.' };
  }
}
