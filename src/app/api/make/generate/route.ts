import { NextResponse, type NextRequest } from 'next/server';
import { getFirestore } from 'firebase-admin/firestore';
import { getStorage } from 'firebase-admin/storage';
import { getOptionalFirebaseAdminApp } from '@/lib/firebase/admin';
import { getFirebaseClientConfig } from '@/lib/firebase/config';
import { isSameOriginRequest } from '@/lib/firebase/csrf';
import { getCurrentFirebaseUser } from '@/lib/firebase/session';
import { analyzeAndGenerateCrochetProject } from '@/lib/make/gemini-vision';
import type { MakeProposalRecord } from '@/lib/make/types';

const MAX_IMAGE_BYTES = 5 * 1024 * 1024;
const ALLOWED_MIME = new Set(['image/jpeg', 'image/png', 'image/webp']);
const MAX_FIRESTORE_DATA_URL_LEN = 450_000;

const RATE_WINDOW_MS = 60_000;
const RATE_MAX_REQUESTS = 8;
const makeRateBuckets = new Map<string, number[]>();

function checkMakeRateLimit(uid: string): boolean {
  const now = Date.now();
  const prev = makeRateBuckets.get(uid) ?? [];
  const recent = prev.filter((ts) => now - ts < RATE_WINDOW_MS);
  if (recent.length >= RATE_MAX_REQUESTS) {
    makeRateBuckets.set(uid, recent);
    return false;
  }
  recent.push(now);
  makeRateBuckets.set(uid, recent);
  return true;
}

function hasValidImageSignature(buf: Buffer, mimeType: string): boolean {
  if (buf.length < 12) return false;
  if (mimeType === 'image/jpeg') {
    return buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff;
  }
  if (mimeType === 'image/png') {
    return (
      buf[0] === 0x89 &&
      buf[1] === 0x50 &&
      buf[2] === 0x4e &&
      buf[3] === 0x47
    );
  }
  if (mimeType === 'image/webp') {
    return (
      buf.slice(0, 4).toString('ascii') === 'RIFF' &&
      buf.slice(8, 12).toString('ascii') === 'WEBP'
    );
  }
  return false;
}

function sanitizeFileName(raw: string): string {
  return (raw.toLowerCase().replace(/[^a-z0-9._-]+/g, '-').slice(0, 60)) || 'inspiration.jpg';
}

export async function POST(request: NextRequest) {
  if (!isSameOriginRequest(request)) {
    return NextResponse.json({ error: 'Cross-origin request blocked.' }, { status: 403 });
  }

  const user = await getCurrentFirebaseUser();
  if (!user) {
    return NextResponse.json(
      { error: 'Please sign in to analyse images and generate crochet patterns.' },
      { status: 401 }
    );
  }

  if (!checkMakeRateLimit(user.uid)) {
    return NextResponse.json(
      { error: 'Too many generation requests. Please wait a minute and try again.' },
      { status: 429 }
    );
  }

  let formData: FormData;
  try {
    formData = await request.formData();
  } catch {
    return NextResponse.json({ error: 'Invalid upload form data.' }, { status: 400 });
  }

  const file = formData.get('file');
  const option = String(formData.get('option') || 'Closest match').trim().slice(0, 60);
  const details = String(formData.get('details') || '').trim().slice(0, 400);
  const rawPreviewUrl = formData.get('previewDataUrl');

  if (!(file instanceof File)) {
    return NextResponse.json({ error: 'Please choose an inspiration image first.' }, { status: 400 });
  }
  if (!ALLOWED_MIME.has(file.type)) {
    return NextResponse.json(
      { error: 'Only JPEG, PNG, and WebP images are supported.' },
      { status: 400 }
    );
  }
  if (file.size <= 0 || file.size > MAX_IMAGE_BYTES) {
    return NextResponse.json(
      { error: 'Image must be 5 MB or smaller.' },
      { status: 400 }
    );
  }

  const buffer = Buffer.from(await file.arrayBuffer());
  if (!hasValidImageSignature(buffer, file.type)) {
    return NextResponse.json(
      { error: 'The uploaded file does not appear to be a valid JPEG, PNG, or WebP image.' },
      { status: 400 }
    );
  }

  const adminApp = getOptionalFirebaseAdminApp();
  if (!adminApp) {
    return NextResponse.json({ error: 'Database service unavailable.' }, { status: 503 });
  }

  const db = getFirestore(adminApp);
  const userDoc = await db.collection('users').doc(user.uid).get();
  const stitchTerms: 'US' | 'UK' =
    userDoc.data()?.settings?.stitch_terms === 'UK' ? 'UK' : 'US';

  // Run real Gemini multimodal vision analysis & pattern generation
  const visionRes = await analyzeAndGenerateCrochetProject({
    imageBase64: buffer.toString('base64'),
    mimeType: file.type,
    option,
    details,
    stitchTerms,
  });

  if (!visionRes.ok || !visionRes.data) {
    return NextResponse.json(
      { error: visionRes.error || 'Image analysis failed.', code: visionRes.code },
      { status: visionRes.status }
    );
  }

  // Handle private image persistence (Firebase Storage when Blaze bucket exists,
  // or private owner-only Firestore thumbnail when Storage is not provisioned)
  let imageStorageMode: MakeProposalRecord['image_storage_mode'] = 'none';
  let imageStoragePath: string | null = null;
  let imageDataUrl: string | null = null;
  let storageNotice: string | null = null;

  const bucketName = getFirebaseClientConfig().config.storageBucket;
  if (bucketName) {
    try {
      const bucket = getStorage(adminApp).bucket(bucketName);
      const [exists] = await bucket.exists();
      if (exists) {
        const storagePath = `users/${user.uid}/make_inspiration/${Date.now()}-${sanitizeFileName(file.name)}`;
        await bucket.file(storagePath).save(buffer, {
          metadata: {
            contentType: file.type,
            metadata: { userId: user.uid },
          },
        });
        imageStorageMode = 'firebase_storage';
        imageStoragePath = storagePath;
      } else {
        storageNotice =
          'Firebase Storage bucket is not provisioned (Blaze plan required). Saved a private compressed preview in Firestore instead.';
      }
    } catch {
      storageNotice =
        'Firebase Storage is unavailable right now. Saved a private compressed preview in Firestore instead.';
    }
  }

  if (
    imageStorageMode === 'none' &&
    typeof rawPreviewUrl === 'string' &&
    rawPreviewUrl.startsWith('data:image/') &&
    rawPreviewUrl.length <= MAX_FIRESTORE_DATA_URL_LEN
  ) {
    imageStorageMode = 'firestore_private';
    imageDataUrl = rawPreviewUrl;
  }

  const docRef = db.collection('make_proposals').doc();
  const now = new Date().toISOString();
  const slug = `make-${docRef.id}`;

  const record: MakeProposalRecord = {
    id: docRef.id,
    user_id: user.uid,
    slug,
    status: visionRes.data.analysis.suitableForCrochet ? 'generated' : 'unsuitable',
    image_storage_mode: imageStorageMode,
    image_storage_path: imageStoragePath,
    image_data_url: imageDataUrl,
    selected_option: option,
    user_details: details,
    analysis: visionRes.data.analysis,
    project: visionRes.data.project,
    saved_to_library: false,
    created_at: now,
    updated_at: now,
  };

  try {
    await docRef.set(record);
  } catch (err) {
    console.error('[api/make/generate] Firestore save error:', err);
    return NextResponse.json(
      { error: 'Pattern generated, but failed to save to Firestore.' },
      { status: 500 }
    );
  }

  return NextResponse.json({
    proposal: record,
    modelUsed: visionRes.modelUsed,
    storageNotice,
  });
}
