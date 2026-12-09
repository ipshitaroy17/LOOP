import { NextResponse, type NextRequest } from 'next/server';
import { getFirestore } from 'firebase-admin/firestore';
import { getOptionalFirebaseAdminApp } from '@/lib/firebase/admin';
import { isSameOriginRequest } from '@/lib/firebase/csrf';
import { getCurrentFirebaseUser } from '@/lib/firebase/session';
import type { MakeProposalRecord } from '@/lib/make/types';

export async function POST(request: NextRequest) {
  if (!isSameOriginRequest(request)) {
    return NextResponse.json({ error: 'Cross-origin request blocked.' }, { status: 403 });
  }

  const user = await getCurrentFirebaseUser();
  if (!user) {
    return NextResponse.json({ error: 'Sign in to save projects.' }, { status: 401 });
  }

  let body: { proposalId?: unknown };
  try {
    body = (await request.json()) as { proposalId?: unknown };
  } catch {
    return NextResponse.json({ error: 'Invalid request body.' }, { status: 400 });
  }

  const proposalId = typeof body.proposalId === 'string' ? body.proposalId.trim() : '';
  if (!proposalId) {
    return NextResponse.json({ error: 'proposalId is required.' }, { status: 400 });
  }

  const adminApp = getOptionalFirebaseAdminApp();
  if (!adminApp) {
    return NextResponse.json({ error: 'Database unavailable.' }, { status: 503 });
  }

  const db = getFirestore(adminApp);
  const propRef = db.collection('make_proposals').doc(proposalId);
  const propSnap = await propRef.get();
  if (!propSnap.exists) {
    return NextResponse.json({ error: 'Generated project not found.' }, { status: 404 });
  }

  const record = propSnap.data() as MakeProposalRecord;
  if (record.user_id !== user.uid) {
    return NextResponse.json({ error: 'Not authorized.' }, { status: 403 });
  }
  if (!record.project) {
    return NextResponse.json({ error: 'No pattern to save.' }, { status: 400 });
  }

  const projectSlug = record.slug || `make-${proposalId}`;
  const now = new Date().toISOString();

  const materialsList = [
    `${record.project.materials.yarnWeight} — ${record.project.materials.yarnType} (${record.project.materials.estimatedQuantity})`,
    `Hook: ${record.project.materials.hookSize}`,
    ...record.project.materials.additionalTools,
  ];

  await Promise.all([
    db.collection('user_projects').doc(`${user.uid}__${projectSlug}`).set(
      {
        user_id: user.uid,
        project_id: projectSlug,
        status: 'saved',
        created_at: now,
        updated_at: now,
        project_summary: {
          slug: projectSlug,
          title: record.project.overview.name,
          description: record.project.overview.description,
          category: 'custom-make',
          difficulty: record.project.overview.difficulty,
          thumbnail_url: '/illustrations/projects/project-placeholder.svg',
          estimated_duration: record.project.overview.estimatedTime,
          estimated_minutes: record.project.overview.estimatedMinutes,
          materials: materialsList,
          skills: record.project.stitchesAndTechniques.requiredStitches,
          published: true,
        },
      },
      { merge: true }
    ),
    propRef.set(
      {
        status: 'saved',
        saved_to_library: true,
        updated_at: now,
      },
      { merge: true }
    ),
  ]);

  return NextResponse.json({
    success: true,
    slug: projectSlug,
  });
}
