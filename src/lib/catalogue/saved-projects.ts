import { getFirestore } from 'firebase-admin/firestore';
import { getOptionalFirebaseAdminApp } from '@/lib/firebase/admin';
import { getCurrentFirebaseUser } from '@/lib/firebase/session';
import type { Project } from './types';
import type { ProjectDifficulty, ProjectStatus } from '@/lib/firebase/types';

export interface SavedProjectItem {
  userProjectId: string;
  status: ProjectStatus;
  savedAt: string;
  project: Project;
}

function mapSummaryToProject(
  projectId: string,
  data: Record<string, unknown>
): Project {
  return {
    id: projectId,
    slug: typeof data.slug === 'string' ? data.slug : projectId,
    title: typeof data.title === 'string' ? data.title : 'Untitled Project',
    description: typeof data.description === 'string' ? data.description : null,
    category: typeof data.category === 'string' ? data.category : 'accessories',
    difficulty: (data.difficulty as ProjectDifficulty) || 'beginner',
    thumbnail_url: typeof data.thumbnail_url === 'string' ? data.thumbnail_url : null,
    estimated_duration:
      typeof data.estimated_duration === 'string' ? data.estimated_duration : null,
    estimated_minutes:
      typeof data.estimated_minutes === 'number' ? data.estimated_minutes : null,
    materials: Array.isArray(data.materials) ? (data.materials as string[]) : [],
    skills: Array.isArray(data.skills) ? (data.skills as string[]) : [],
    published: data.published !== false,
    created_at:
      typeof data.created_at === 'string' ? data.created_at : new Date().toISOString(),
    updated_at:
      typeof data.updated_at === 'string' ? data.updated_at : new Date().toISOString(),
  };
}

/**
 * Returns a Set of project IDs saved (or active) by the current authenticated user.
 */
export async function getUserSavedProjectIds(): Promise<Set<string>> {
  const adminApp = getOptionalFirebaseAdminApp();
  if (!adminApp) return new Set();

  try {
    const user = await getCurrentFirebaseUser();
    if (!user) return new Set();

    const db = getFirestore(adminApp);
    const snapshot = await db
      .collection('user_projects')
      .where('user_id', '==', user.uid)
      .get();

    const ids = new Set<string>();
    for (const doc of snapshot.docs) {
      const projectId = doc.data()?.project_id;
      if (typeof projectId === 'string') {
        ids.add(projectId);
      }
    }
    return ids;
  } catch (err) {
    console.error('[getUserSavedProjectIds] Firestore error:', err);
    return new Set();
  }
}

/**
 * Checks whether a specific project is saved by the current authenticated user.
 */
export async function isProjectSavedByUser(projectId: string): Promise<boolean> {
  const adminApp = getOptionalFirebaseAdminApp();
  if (!adminApp || !projectId) return false;

  try {
    const user = await getCurrentFirebaseUser();
    if (!user) return false;

    const db = getFirestore(adminApp);
    const docSnap = await db
      .collection('user_projects')
      .doc(`${user.uid}__${projectId}`)
      .get();

    return docSnap.exists;
  } catch (err) {
    console.error('[isProjectSavedByUser] Firestore error:', err);
    return false;
  }
}

/**
 * Retrieves all saved projects for the current authenticated user from Cloud Firestore,
 * using denormalized project_summary or fetching the referenced projects document.
 */
export async function getUserSavedProjects(): Promise<{
  savedProjects: SavedProjectItem[];
  error: string | null;
}> {
  const adminApp = getOptionalFirebaseAdminApp();
  if (!adminApp) {
    return {
      savedProjects: [],
      error: 'Database connection is not configured.',
    };
  }

  try {
    const user = await getCurrentFirebaseUser();
    if (!user) {
      return {
        savedProjects: [],
        error: 'You must be signed in to view saved projects.',
      };
    }

    const db = getFirestore(adminApp);
    const snapshot = await db
      .collection('user_projects')
      .where('user_id', '==', user.uid)
      .get();

    const items = await Promise.all(
      snapshot.docs.map(async (doc) => {
        const data = doc.data();
        const projectId = String(data.project_id || '');
        if (!projectId) return null;

        let projectData: Record<string, unknown> | null =
          data.project_summary && typeof data.project_summary === 'object'
            ? (data.project_summary as Record<string, unknown>)
            : null;

        if (!projectData) {
          const projectDoc = await db.collection('projects').doc(projectId).get();
          if (!projectDoc.exists) return null;
          projectData = projectDoc.data() as Record<string, unknown>;
        }

        if (projectData.published === false) return null;

        return {
          userProjectId: doc.id,
          status: (data.status as ProjectStatus) || 'saved',
          savedAt:
            typeof data.created_at === 'string'
              ? data.created_at
              : new Date().toISOString(),
          project: mapSummaryToProject(projectId, projectData),
        } satisfies SavedProjectItem;
      })
    );

    const savedProjects = items
      .filter((item): item is SavedProjectItem => item !== null)
      .sort((a, b) => b.savedAt.localeCompare(a.savedAt));

    return { savedProjects, error: null };
  } catch (err) {
    console.error('[getUserSavedProjects] Firestore error:', err);
    return {
      savedProjects: [],
      error: 'Unable to load your saved projects.',
    };
  }
}
