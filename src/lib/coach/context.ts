import { getFirestore } from 'firebase-admin/firestore';
import { getOptionalFirebaseAdminApp } from '@/lib/firebase/admin';

export interface CoachContextSummary {
  experienceLevel: string | null;
  stitchTerms: 'US' | 'UK';
  projectTitle: string | null;
  projectSlug: string | null;
  yarnCount: number;
  hookSizes: string[];
}

export interface CoachFullContext {
  summary: CoachContextSummary;
  promptBlock: string;
}

/**
 * Loads authenticated user's crochet context directly from Cloud Firestore
 * using the verified server-side Firebase UID. Never trusts client-supplied context.
 */
export async function loadAuthenticatedCoachContext(
  uid: string,
  proposalId?: string | null
): Promise<CoachFullContext> {
  if (typeof window !== 'undefined') {
    throw new Error('loadAuthenticatedCoachContext must only run on the server.');
  }

  const defaultSummary: CoachContextSummary = {
    experienceLevel: null,
    stitchTerms: 'US',
    projectTitle: null,
    projectSlug: null,
    yarnCount: 0,
    hookSizes: [],
  };

  const adminApp = getOptionalFirebaseAdminApp();
  if (!adminApp || !uid) {
    return { summary: defaultSummary, promptBlock: '' };
  }

  try {
    const db = getFirestore(adminApp);
    const [userDoc, projectsSnap, yarnSnap, hooksSnap] = await Promise.all([
      db.collection('users').doc(uid).get(),
      db.collection('user_projects').where('user_id', '==', uid).get(),
      db.collection('user_yarn').where('user_id', '==', uid).limit(15).get(),
      db.collection('user_hooks').where('user_id', '==', uid).limit(15).get(),
    ]);

    const userData = userDoc.data() ?? {};
    const experienceLevel =
      typeof userData.experience_level === 'string'
        ? userData.experience_level
        : null;
    const stitchTerms: 'US' | 'UK' =
      userData.settings?.stitch_terms === 'UK' ? 'UK' : 'US';
    const onboardingPrefs = userData.onboarding_preferences ?? null;

    // Pick most recently saved / in-progress project
    const sortedProjects = projectsSnap.docs
      .map((d) => d.data())
      .sort((a, b) =>
        String(b.created_at || '').localeCompare(String(a.created_at || ''))
      );

    const activeProject = sortedProjects[0];
    let projectTitle: string | null = null;
    let projectSlug: string | null = null;
    let projectDetailsLine = '';
    let progressNotesLine = '';

    if (activeProject) {
      const summaryObj = activeProject.project_summary as
        | { title?: string; slug?: string; difficulty?: string }
        | undefined;
      projectTitle = summaryObj?.title ?? null;
      projectSlug = summaryObj?.slug ?? null;
      const projectId = String(activeProject.project_id || projectSlug || '');

      if (projectId) {
        const [projDoc, progressDoc, countersSnap] = await Promise.all([
          db.collection('projects').doc(projectId).get(),
          db.collection('learning_progress').doc(`${uid}__${projectId}`).get(),
          db
            .collection('project_counters')
            .where('user_id', '==', uid)
            .where('project_id', '==', projectId)
            .get(),
        ]);

        if (projDoc.exists) {
          const p = projDoc.data()!;
          projectTitle = String(p.title || projectTitle || '');
          projectSlug = String(p.slug || projectSlug || '');
          const skills = Array.isArray(p.skills) ? p.skills.join(', ') : '';
          const materials = Array.isArray(p.materials) ? p.materials.join('; ') : '';
          projectDetailsLine = `Current project: "${projectTitle}" (difficulty: ${p.difficulty || 'unknown'}, status: ${activeProject.status || 'saved'}). Skills: ${skills || 'n/a'}. Materials: ${materials || 'n/a'}.`;
        } else if (projectTitle) {
          projectDetailsLine = `Current project: "${projectTitle}" (status: ${activeProject.status || 'saved'}).`;
        }

        const notes = progressDoc.exists ? String(progressDoc.data()?.notes || '').trim() : '';
        const counterParts = countersSnap.docs
          .map((c) => `${c.data().name}: ${c.data().value}`)
          .filter(Boolean);
        if (notes || counterParts.length > 0) {
          progressNotesLine = `Project progress — Counters: ${counterParts.join(', ') || 'none'}. Notes: ${notes ? notes.slice(0, 300) : 'none'}.`;
        }
      }
    }

    const yarns = yarnSnap.docs.map((d) => {
      const y = d.data();
      return `${y.name || 'Yarn'} (${y.weight || 'worsted'}, ${y.yardage || 0} yd)`;
    });

    const hookSizes = hooksSnap.docs
      .map((d) => String(d.data().size || '').trim())
      .filter(Boolean);

    const lines: string[] = [
      `User crochet skill level: ${experienceLevel || 'not specified (assume beginner-friendly explanations)'}.`,
      `Preferred terminology: ${stitchTerms} crochet terms.`,
    ];

    if (proposalId) {
      const propDoc = await db.collection('make_proposals').doc(proposalId).get();
      if (propDoc.exists && propDoc.data()?.user_id === uid && propDoc.data()?.project) {
        const p = propDoc.data()!.project;
        projectTitle = p.overview?.name || projectTitle;
        projectSlug = propDoc.data()!.slug || projectSlug;
        const stepsPreview = Array.isArray(p.pattern?.roundsOrRows)
          ? p.pattern.roundsOrRows
              .slice(0, 15)
              .map((s: { label?: string; instruction?: string; stitchCount?: string }) =>
                `${s.label}: ${s.instruction} (${s.stitchCount})`
              )
              .join(' | ')
          : '';
        lines.push(
          `Active Make This Generated Project: "${p.overview?.name}" (${p.overview?.difficulty}, ${p.overview?.estimatedTime}).`,
          `Materials: ${p.materials?.yarnWeight} ${p.materials?.yarnType}, Hook: ${p.materials?.hookSize}, Colors: ${(p.materials?.requiredColors || []).join(', ')}.`,
          `Stitches: ${(p.stitchesAndTechniques?.requiredStitches || []).join(', ')}.`,
          `Generated Pattern Steps: ${stepsPreview.slice(0, 1400)}`
        );
      }
    }

    if (onboardingPrefs && typeof onboardingPrefs === 'object') {
      lines.push(`Onboarding preferences: ${JSON.stringify(onboardingPrefs).slice(0, 400)}.`);
    }
    if (projectDetailsLine) lines.push(projectDetailsLine);
    if (progressNotesLine) lines.push(progressNotesLine);
    if (yarns.length > 0) lines.push(`User's yarn stash: ${yarns.join('; ')}.`);
    if (hookSizes.length > 0) lines.push(`User's crochet hooks: ${hookSizes.join(', ')}.`);

    return {
      summary: {
        experienceLevel,
        stitchTerms,
        projectTitle,
        projectSlug,
        yarnCount: yarns.length,
        hookSizes,
      },
      promptBlock: lines.join('\n'),
    };
  } catch (err) {
    console.error('[loadAuthenticatedCoachContext] Firestore error:', err);
    return { summary: defaultSummary, promptBlock: '' };
  }
}
