import { NextResponse, type NextRequest } from 'next/server';
import { getFirestore } from 'firebase-admin/firestore';
import { getOptionalFirebaseAdminApp } from '@/lib/firebase/admin';
import { isSameOriginRequest } from '@/lib/firebase/csrf';
import { getCurrentFirebaseUser } from '@/lib/firebase/session';
import { adjustGeneratedCrochetProject } from '@/lib/make/gemini-vision';
import type { MakeProposalRecord } from '@/lib/make/types';

type AdjustAction = 'regenerate' | 'easier' | 'colors' | 'size';

export async function POST(request: NextRequest) {
  if (!isSameOriginRequest(request)) {
    return NextResponse.json({ error: 'Cross-origin request blocked.' }, { status: 403 });
  }

  const user = await getCurrentFirebaseUser();
  if (!user) {
    return NextResponse.json({ error: 'Authentication required.' }, { status: 401 });
  }

  let body: {
    proposalId?: unknown;
    action?: unknown;
    value?: unknown;
  };
  try {
    body = (await request.json()) as typeof body;
  } catch {
    return NextResponse.json({ error: 'Invalid JSON payload.' }, { status: 400 });
  }

  const proposalId = typeof body.proposalId === 'string' ? body.proposalId.trim() : '';
  const action = String(body.action || '') as AdjustAction;
  const value = typeof body.value === 'string' ? body.value.trim().slice(0, 120) : '';

  if (!proposalId || !['regenerate', 'easier', 'colors', 'size'].includes(action)) {
    return NextResponse.json({ error: 'Invalid adjustment request.' }, { status: 400 });
  }

  const adminApp = getOptionalFirebaseAdminApp();
  if (!adminApp) {
    return NextResponse.json({ error: 'Database unavailable.' }, { status: 503 });
  }

  const db = getFirestore(adminApp);
  const docRef = db.collection('make_proposals').doc(proposalId);
  const snap = await docRef.get();
  if (!snap.exists) {
    return NextResponse.json({ error: 'Generated project not found.' }, { status: 404 });
  }

  const record = snap.data() as MakeProposalRecord;
  if (record.user_id !== user.uid) {
    return NextResponse.json({ error: 'Not authorized.' }, { status: 403 });
  }
  if (!record.project) {
    return NextResponse.json(
      { error: 'This image was not suitable for crochet pattern generation.' },
      { status: 400 }
    );
  }

  const userDoc = await db.collection('users').doc(user.uid).get();
  const stitchTerms: 'US' | 'UK' =
    userDoc.data()?.settings?.stitch_terms === 'UK' ? 'UK' : 'US';

  let adjustmentInstruction = '';
  if (action === 'regenerate') {
    adjustmentInstruction =
      'Regenerate a fresh, improved crochet pattern variation for this same inspiration item with clear stitch counts and practical construction.';
  } else if (action === 'easier') {
    adjustmentInstruction =
      'Simplify this project to beginner difficulty: use only basic stitches (chain, single crochet, half double crochet, or double crochet), reduce complex shaping, and explain every step gently.';
  } else if (action === 'colors') {
    adjustmentInstruction = `Update the project colour palette to: "${value || 'soft pastel cream, sage, and dusty pink'}". Adjust materials.requiredColors and colour-change notes in the pattern accordingly.`;
  } else if (action === 'size') {
    adjustmentInstruction = `Adjust the finished project size to: "${value || 'Smaller / compact version'}". Recalculate approximate dimensions, yarn quantity, and round/row stitch counts consistently.`;
  }

  const visionRes = await adjustGeneratedCrochetProject({
    analysis: record.analysis,
    currentProject: record.project,
    option: record.selected_option,
    details: record.user_details,
    stitchTerms,
    adjustmentInstruction,
  });

  if (!visionRes.ok || !visionRes.data?.project) {
    return NextResponse.json(
      { error: visionRes.error || 'Could not adjust pattern.' },
      { status: visionRes.status }
    );
  }

  const updatedAt = new Date().toISOString();
  await docRef.set(
    {
      analysis: visionRes.data.analysis,
      project: visionRes.data.project,
      updated_at: updatedAt,
    },
    { merge: true }
  );

  return NextResponse.json({
    proposal: {
      ...record,
      analysis: visionRes.data.analysis,
      project: visionRes.data.project,
      updated_at: updatedAt,
    },
  });
}
