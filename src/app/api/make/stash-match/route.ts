import { NextResponse, type NextRequest } from 'next/server';
import { getFirestore } from 'firebase-admin/firestore';
import { getOptionalFirebaseAdminApp } from '@/lib/firebase/admin';
import { getCurrentFirebaseUser } from '@/lib/firebase/session';
import type { MakeProposalRecord, StashComparisonResult } from '@/lib/make/types';

export async function POST(request: NextRequest) {
  const user = await getCurrentFirebaseUser();
  if (!user) {
    return NextResponse.json({ error: 'Sign in to check your yarn stash.' }, { status: 401 });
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
  const [propDoc, yarnSnap, hookSnap] = await Promise.all([
    db.collection('make_proposals').doc(proposalId).get(),
    db.collection('user_yarn').where('user_id', '==', user.uid).get(),
    db.collection('user_hooks').where('user_id', '==', user.uid).get(),
  ]);

  if (!propDoc.exists) {
    return NextResponse.json({ error: 'Project not found.' }, { status: 404 });
  }
  const record = propDoc.data() as MakeProposalRecord;
  if (record.user_id !== user.uid) {
    return NextResponse.json({ error: 'Not authorized.' }, { status: 403 });
  }
  if (!record.project) {
    return NextResponse.json({ error: 'No generated materials to compare.' }, { status: 400 });
  }

  const ownedYarns = yarnSnap.docs.map((d) => ({
    name: String(d.data().name || ''),
    weight: String(d.data().weight || '').toLowerCase(),
    yardage: Number(d.data().yardage) || 0,
  }));
  const ownedHooks = hookSnap.docs.map((d) => String(d.data().size || '').trim());

  const reqWeight = record.project.materials.yarnWeight.toLowerCase();
  const reqHook = record.project.materials.hookSize.toLowerCase();
  const reqHookMm = reqHook.match(/(\d+(?:\.\d+)?)\s*mm/)?.[1];

  const owned: string[] = [];
  const missing: string[] = [];
  const substitutions: string[] = [];

  // Compare yarn weight
  const matchingWeightYarns = ownedYarns.filter(
    (y) => y.weight && reqWeight.includes(y.weight)
  );
  if (matchingWeightYarns.length > 0) {
    owned.push(
      `Matching yarn in stash: ${matchingWeightYarns
        .map((y) => `${y.name} (${y.weight}, ${y.yardage} yd)`)
        .join(', ')}`
    );
  } else {
    missing.push(
      `Yarn: ${record.project.materials.yarnWeight} (${record.project.materials.estimatedQuantity})`
    );
    if (ownedYarns.length > 0) {
      substitutions.push(
        `You have ${ownedYarns[0].name} (${ownedYarns[0].weight}, ${ownedYarns[0].yardage} yd) in your stash — you could substitute it and adjust hook size for gauge.`
      );
    }
  }

  // Compare hook size
  const exactHook = ownedHooks.find((h) => {
    const hLower = h.toLowerCase();
    return reqHookMm ? hLower.includes(reqHookMm) : hLower === reqHook;
  });

  if (exactHook) {
    owned.push(`Crochet hook: ${exactHook}`);
  } else {
    missing.push(`Crochet hook: ${record.project.materials.hookSize}`);
    if (reqHookMm && ownedHooks.length > 0) {
      const targetMm = Number(reqHookMm);
      const closeHook = ownedHooks.find((h) => {
        const mm = Number(h.match(/(\d+(?:\.\d+)?)/)?.[1]);
        return Number.isFinite(mm) && Math.abs(mm - targetMm) <= 0.5;
      });
      if (closeHook) {
        substitutions.push(
          `Your ${closeHook} hook is within 0.5mm of the recommended ${record.project.materials.hookSize} and can work with slight tension adjustment.`
        );
      }
    }
  }

  // Additional tools are never assumed owned
  for (const tool of record.project.materials.additionalTools) {
    missing.push(`Tool/accessory (not tracked in stash): ${tool}`);
  }

  const result: StashComparisonResult = {
    owned,
    missing,
    substitutions,
    summary:
      ownedYarns.length === 0 && ownedHooks.length === 0
        ? 'Your saved stash is currently empty. Add yarns and hooks on the Stash page to match them here.'
        : `Checked ${ownedYarns.length} yarn(s) and ${ownedHooks.length} hook(s) from your saved stash.`,
  };

  return NextResponse.json({ comparison: result });
}
