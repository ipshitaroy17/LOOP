'use client';

import {
  GoogleAuthProvider,
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updateProfile,
} from 'firebase/auth';
import { getFirebaseAuth } from './client';
import { getFirebaseAuthErrorMessage } from './auth-errors';

export interface FirebaseAuthClientResult {
  success: boolean;
  error?: string;
  redirectTo?: string;
  onboardingCompleted?: boolean;
}

async function exchangeTokenForSession(params: {
  idToken: string;
  displayName?: string;
  redirect?: string | null;
}): Promise<FirebaseAuthClientResult> {
  const res = await fetch('/api/auth/session', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(params),
  });

  const data = (await res.json()) as {
    success?: boolean;
    error?: string;
    redirectTo?: string;
    onboardingCompleted?: boolean;
  };

  if (!res.ok || !data.success) {
    return {
      success: false,
      error: data.error || 'Failed to establish secure session.',
    };
  }

  return {
    success: true,
    redirectTo: data.redirectTo || '/dashboard',
    onboardingCompleted: data.onboardingCompleted,
  };
}

export async function signInWithFirebaseEmail(params: {
  email: string;
  password: string;
  redirect?: string | null;
}): Promise<FirebaseAuthClientResult> {
  try {
    const auth = getFirebaseAuth();
    const credential = await signInWithEmailAndPassword(auth, params.email, params.password);
    const idToken = await credential.user.getIdToken();

    return await exchangeTokenForSession({
      idToken,
      redirect: params.redirect,
    });
  } catch (err) {
    return {
      success: false,
      error: getFirebaseAuthErrorMessage(
        err,
        'Unable to connect to login service. Please check your network connection and try again.'
      ),
    };
  }
}

export async function signUpWithFirebaseEmail(params: {
  displayName: string;
  email: string;
  password: string;
}): Promise<FirebaseAuthClientResult> {
  try {
    const auth = getFirebaseAuth();
    const credential = await createUserWithEmailAndPassword(auth, params.email, params.password);

    if (params.displayName) {
      await updateProfile(credential.user, { displayName: params.displayName });
    }

    const idToken = await credential.user.getIdToken(true);

    return await exchangeTokenForSession({
      idToken,
      displayName: params.displayName,
    });
  } catch (err) {
    return {
      success: false,
      error: getFirebaseAuthErrorMessage(
        err,
        'Unable to connect to registration service. Please try again.'
      ),
    };
  }
}

export async function signInWithFirebaseGoogle(params?: {
  redirect?: string | null;
}): Promise<FirebaseAuthClientResult> {
  try {
    const auth = getFirebaseAuth();
    const provider = new GoogleAuthProvider();
    provider.setCustomParameters({ prompt: 'select_account' });

    const credential = await signInWithPopup(auth, provider);
    const idToken = await credential.user.getIdToken();

    return await exchangeTokenForSession({
      idToken,
      displayName: credential.user.displayName ?? undefined,
      redirect: params?.redirect,
    });
  } catch (err) {
    return {
      success: false,
      error: getFirebaseAuthErrorMessage(
        err,
        'Google sign-in failed. Please try again.'
      ),
    };
  }
}

export async function signOutFirebaseClient(): Promise<void> {
  try {
    const auth = getFirebaseAuth();
    await signOut(auth);
  } catch {
    // Ignore client signout failure if SDK isn't initialized
  }
  await fetch('/api/auth/session', { method: 'DELETE' });
}
