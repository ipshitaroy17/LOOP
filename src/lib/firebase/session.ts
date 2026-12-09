import { cookies } from 'next/headers';
import { getAuth, type DecodedIdToken } from 'firebase-admin/auth';
import { getFirestore } from 'firebase-admin/firestore';
import { getOptionalFirebaseAdminApp } from './admin';
import type { ExperienceLevel } from '@/lib/firebase/types';
import type { OnboardingPreferences } from '@/lib/onboarding/types';

export const FIREBASE_SESSION_COOKIE_NAME = '__session';
export const SESSION_DURATION_SECONDS = 60 * 60 * 24 * 5; // 5 days
export const SESSION_DURATION_MS = SESSION_DURATION_SECONDS * 1000;

export interface FirebaseUserProfile {
  id: string;
  display_name: string | null;
  email: string | null;
  experience_level: ExperienceLevel | null;
  onboarding_preferences: OnboardingPreferences | null;
  onboarding_completed: boolean;
  isNewUser: boolean;
}

/**
 * Verifies the HTTP-only Firebase session cookie from Next.js request cookies.
 * Checks for revoked tokens (`checkRevoked = true`).
 * Returns null if unauthenticated, expired, revoked, or Admin SDK is unconfigured.
 */
export async function getCurrentFirebaseUser(): Promise<DecodedIdToken | null> {
  if (typeof window !== 'undefined') {
    throw new Error('src/lib/firebase/session.ts must only be used on the server.');
  }
  const adminApp = getOptionalFirebaseAdminApp();
  if (!adminApp) {
    return null;
  }

  const cookieStore = await cookies();
  const sessionCookie = cookieStore.get(FIREBASE_SESSION_COOKIE_NAME)?.value;
  if (!sessionCookie) {
    return null;
  }

  try {
    const auth = getAuth(adminApp);
    return await auth.verifySessionCookie(sessionCookie, true);
  } catch {
    return null;
  }
}

/**
 * Ensures a user document exists in Cloud Firestore (`users/{uid}`) and returns
 * the normalized profile fields used by onboarding and dashboard.
 */
export async function getOrCreateFirebaseUserProfile(
  uid: string,
  defaults?: { displayName?: string | null; email?: string | null }
): Promise<FirebaseUserProfile | null> {
  const adminApp = getOptionalFirebaseAdminApp();
  if (!adminApp) {
    return null;
  }

  const db = getFirestore(adminApp);
  const docRef = db.collection('users').doc(uid);
  const snap = await docRef.get();

  if (!snap.exists) {
    const now = new Date().toISOString();
    const initialProfile = {
      display_name: defaults?.displayName ?? null,
      email: defaults?.email ?? null,
      experience_level: null,
      onboarding_preferences: {},
      onboarding_completed: false,
      welcome_email_sent: false,
      welcome_email_status: 'pending',
      created_at: now,
      updated_at: now,
    };
    await docRef.set(initialProfile, { merge: true });
    return {
      id: uid,
      display_name: initialProfile.display_name,
      email: initialProfile.email,
      experience_level: null,
      onboarding_preferences: null,
      onboarding_completed: false,
      isNewUser: true,
    };
  }

  const data = snap.data() ?? {};
  return {
    id: uid,
    display_name: typeof data.display_name === 'string' ? data.display_name : defaults?.displayName ?? null,
    email: typeof data.email === 'string' ? data.email : defaults?.email ?? null,
    experience_level: (data.experience_level as ExperienceLevel | null) ?? null,
    onboarding_preferences: (data.onboarding_preferences as OnboardingPreferences | null) ?? null,
    onboarding_completed: Boolean(data.onboarding_completed),
    isNewUser: false,
  };
}

/**
 * Revokes the user's Firebase refresh tokens server-side and clears the session cookie.
 */
export async function revokeCurrentFirebaseSession(): Promise<void> {
  const cookieStore = await cookies();
  const sessionCookie = cookieStore.get(FIREBASE_SESSION_COOKIE_NAME)?.value;
  const adminApp = getOptionalFirebaseAdminApp();

  if (sessionCookie && adminApp) {
    try {
      const auth = getAuth(adminApp);
      const decoded = await auth.verifySessionCookie(sessionCookie, false);
      await auth.revokeRefreshTokens(decoded.sub);
    } catch {
      // Cookie already invalid or expired; proceed with clearing cookie
    }
  }

  cookieStore.set(FIREBASE_SESSION_COOKIE_NAME, '', {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
    maxAge: 0,
  });
}
