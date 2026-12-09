import { NextResponse, type NextRequest } from 'next/server';
import { getFirestore } from 'firebase-admin/firestore';
import { getStorage } from 'firebase-admin/storage';
import { getOptionalFirebaseAdminApp } from '@/lib/firebase/admin';
import { getFirebaseClientConfig } from '@/lib/firebase/config';
import { getCurrentFirebaseUser } from '@/lib/firebase/session';
import type { MakeProposalRecord } from '@/lib/make/types';

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ proposalId: string }> }
) {
  const user = await getCurrentFirebaseUser();
  if (!user) {
    return NextResponse.json({ error: 'Authentication required.' }, { status: 401 });
  }

  const { proposalId } = await context.params;
  const adminApp = getOptionalFirebaseAdminApp();
  if (!adminApp) {
    return NextResponse.json({ error: 'Database unavailable.' }, { status: 503 });
  }

  const db = getFirestore(adminApp);
  const snap = await db.collection('make_proposals').doc(proposalId).get();
  if (!snap.exists) {
    return NextResponse.json({ error: 'Not found.' }, { status: 404 });
  }

  const record = snap.data() as MakeProposalRecord;
  if (record.user_id !== user.uid) {
    return NextResponse.json({ error: 'Not authorized.' }, { status: 403 });
  }

  let signedImageUrl: string | null = record.image_data_url ?? null;
  if (
    !signedImageUrl &&
    record.image_storage_mode === 'firebase_storage' &&
    record.image_storage_path?.startsWith(`users/${user.uid}/make_inspiration/`)
  ) {
    const bucketName = getFirebaseClientConfig().config.storageBucket;
    if (bucketName) {
      try {
        const [url] = await getStorage(adminApp)
          .bucket(bucketName)
          .file(record.image_storage_path)
          .getSignedUrl({ action: 'read', expires: Date.now() + 3600_000 });
        signedImageUrl = url;
      } catch {
        signedImageUrl = null;
      }
    }
  }

  return NextResponse.json({ proposal: record, signedImageUrl });
}
