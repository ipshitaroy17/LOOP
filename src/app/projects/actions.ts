'use server';

import { revalidatePath } from 'next/cache';
import { getFirestore } from 'firebase-admin/firestore';
import { getOptionalFirebaseAdminApp } from '@/lib/firebase/admin';
import { getCurrentFirebaseUser } from '@/lib/firebase/session';

export interface ToggleSaveResult {
  success: boolean;
  isSaved?: boolean;
  error?: string;
  requiresAuth?: boolean;
}

/**
 * Toggles a project's saved status for the currently authenticated Firebase user
 * using Cloud Firestore (`user_projects/{uid}__{projectId}`).
 *
 * Preserves active learning progress: refuses to overwrite or delete
 * records with status 'in_progress' or 'completed'.
 */
export async function toggleSaveProjectAction(
  projectId: string,
  currentlySaved: boolean
): Promise<ToggleSaveResult> {
  if (!projectId) {
    return { success: false, error: 'Project ID is required.' };
  }

  const user = await getCurrentFirebaseUser();
  if (!user) {
    return {
      success: false,
      requiresAuth: true,
      error: 'You must be signed in to save projects.',
    };
  }

  const adminApp = getOptionalFirebaseAdminApp();
  if (!adminApp) {
    return {
      success: false,
      error: 'Database service is unavailable.',
    };
  }

  try {
    const db = getFirestore(adminApp);
    const docId = `${user.uid}__${projectId}`;
    const docRef = db.collection('user_projects').doc(docId);
    const existingSnap = await docRef.get();

    if (currentlySaved) {
      if (!existingSnap.exists) {
        return { success: true, isSaved: false };
      }

      const existingStatus = existingSnap.data()?.status;
      if (existingStatus !== 'saved') {
        return {
          success: false,
          isSaved: true,
          error:
            'This project has active learning progress or has been completed. It cannot be removed from your projects.',
        };
      }

      await docRef.delete();

      revalidatePath('/my-projects');
      revalidatePath('/explore');
      revalidatePath('/dashboard');
      return { success: true, isSaved: false };
    } else {
      if (existingSnap.exists) {
        return { success: true, isSaved: true };
      }

      const projectSnap = await db.collection('projects').doc(projectId).get();
      const projectData = projectSnap.exists ? projectSnap.data() : null;
      const now = new Date().toISOString();

      await docRef.set({
        user_id: user.uid,
        project_id: projectId,
        status: 'saved',
        created_at: now,
        updated_at: now,
        ...(projectData
          ? {
              project_summary: {
                slug: projectData.slug ?? projectId,
                title: projectData.title ?? 'Untitled Project',
                description: projectData.description ?? null,
                category: projectData.category ?? 'accessories',
                difficulty: projectData.difficulty ?? 'beginner',
                thumbnail_url: projectData.thumbnail_url ?? null,
                estimated_duration: projectData.estimated_duration ?? null,
                estimated_minutes: projectData.estimated_minutes ?? null,
                materials: Array.isArray(projectData.materials) ? projectData.materials : [],
                skills: Array.isArray(projectData.skills) ? projectData.skills : [],
                published: projectData.published !== false,
              },
            }
          : {}),
      });

      revalidatePath('/my-projects');
      revalidatePath('/explore');
      revalidatePath('/dashboard');
      return { success: true, isSaved: true };
    }
  } catch (err) {
    console.error('[toggleSaveProjectAction] Firestore error:', err);
    return {
      success: false,
      error: 'A network error occurred while updating your saved projects.',
    };
  }
}

/**
 * Explicit action to remove a project from My Projects.
 */
export async function removeSavedProjectAction(projectId: string): Promise<ToggleSaveResult> {
  return await toggleSaveProjectAction(projectId, true);
}
