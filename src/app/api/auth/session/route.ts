import { NextResponse, type NextRequest } from 'next/server';
import { getAuth, type DecodedIdToken } from 'firebase-admin/auth';
import { getOptionalFirebaseAdminApp } from '@/lib/firebase/admin';
import { isSameOriginRequest } from '@/lib/firebase/csrf';
import {
  FIREBASE_SESSION_COOKIE_NAME,
  SESSION_DURATION_MS,
  SESSION_DURATION_SECONDS,
  getOrCreateFirebaseUserProfile,
  revokeCurrentFirebaseSession,
} from '@/lib/firebase/session';
import { sendWelcomeEmailIfNeeded } from '@/lib/email/notifications';

function getSafeRedirect(target: string | null | undefined): string | null {
  if (
    target &&
    target.startsWith('/') &&
    !target.startsWith('//') &&
    !target.startsWith('/\\')
  ) {
    return target;
  }
  return null;
}

/**
 * POST /api/auth/session
 * Exchanges a verified Firebase ID token for an HTTP-only Firebase session cookie.
 */
export async function POST(request: NextRequest) {
  if (!isSameOriginRequest(request)) {
    return NextResponse.json({ error: 'Cross-origin request blocked.' }, { status: 403 });
  }

  const adminApp = getOptionalFirebaseAdminApp();
  if (!adminApp) {
    return NextResponse.json(
      {
        error:
          'Server authentication is not configured yet. Add FIREBASE_PROJECT_ID, FIREBASE_CLIENT_EMAIL, and FIREBASE_PRIVATE_KEY to .env.local.',
      },
      { status: 503 }
    );
  }

  let body: { idToken?: unknown; displayName?: unknown; redirect?: unknown };
  try {
    body = (await request.json()) as {
      idToken?: unknown;
      displayName?: unknown;
      redirect?: unknown;
    };
  } catch {
    return NextResponse.json({ error: 'Invalid request payload.' }, { status: 400 });
  }

  const idToken = typeof body.idToken === 'string' ? body.idToken.trim() : '';
  if (!idToken) {
    return NextResponse.json({ error: 'Missing authentication token.' }, { status: 400 });
  }

  const adminAuth = getAuth(adminApp);
  let decoded: DecodedIdToken;
  let sessionCookie: string;

  try {
    decoded = await adminAuth.verifyIdToken(idToken, true);
    sessionCookie = await adminAuth.createSessionCookie(idToken, {
      expiresIn: SESSION_DURATION_MS,
    });
  } catch (err) {
    console.error('[api/auth/session] Token verification failed:', err);
    return NextResponse.json(
      { error: 'Unable to verify authentication session. Please try again.' },
      { status: 401 }
    );
  }

  const displayName =
    typeof body.displayName === 'string' && body.displayName.trim()
      ? body.displayName.trim().slice(0, 50)
      : typeof decoded.name === 'string'
      ? decoded.name
      : null;

  const email = typeof decoded.email === 'string' ? decoded.email : null;

  let onboardingCompleted = false;
  let isNewUser = false;
  try {
    const profile = await getOrCreateFirebaseUserProfile(decoded.uid, {
      displayName,
      email,
    });
    onboardingCompleted = profile?.onboarding_completed ?? false;
    isNewUser = profile?.isNewUser ?? false;
  } catch (err) {
    console.error('[api/auth/session] Firestore profile sync failed:', err);
    return NextResponse.json(
      {
        error:
          'Account authenticated, but user profile storage is unavailable. Verify Cloud Firestore is enabled in Firebase Console.',
      },
      { status: 503 }
    );
  }

  // Trigger welcome email using the verified token email (never client-provided).
  // Non-fatal: email failures are logged and retried safely on next login without blocking sign-in.
  try {
    await sendWelcomeEmailIfNeeded({
      uid: decoded.uid,
      email,
      displayName,
      isNewUser,
    });
  } catch (err) {
    console.error('[api/auth/session] Welcome email error:', err);
  }

  const requestedRedirect =
    typeof body.redirect === 'string' ? getSafeRedirect(body.redirect) : null;

  const redirectTo = requestedRedirect
    ? requestedRedirect
    : onboardingCompleted
    ? '/dashboard'
    : '/onboarding';

  const response = NextResponse.json({
    success: true,
    onboardingCompleted,
    redirectTo,
  });

  response.cookies.set(FIREBASE_SESSION_COOKIE_NAME, sessionCookie, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
    maxAge: SESSION_DURATION_SECONDS,
  });

  return response;
}

/**
 * DELETE /api/auth/session
 * Revokes the current user's refresh tokens server-side and clears the session cookie.
 */
export async function DELETE(request: NextRequest) {
  if (!isSameOriginRequest(request)) {
    return NextResponse.json({ error: 'Cross-origin request blocked.' }, { status: 403 });
  }

  try {
    await revokeCurrentFirebaseSession();
    return NextResponse.json({ success: true });
  } catch {
    return NextResponse.json({ success: true });
  }
}
