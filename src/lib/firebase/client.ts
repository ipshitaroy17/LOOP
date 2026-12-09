import { getApp, getApps, initializeApp, type FirebaseApp } from 'firebase/app';
import { getAuth, type Auth } from 'firebase/auth';
import { getFirestore, type Firestore } from 'firebase/firestore';
import { assertFirebaseClientConfig, getFirebaseClientConfig } from './config';

export interface FirebaseClientServices {
  app: FirebaseApp;
  auth: Auth;
  db: Firestore;
}

/**
 * Returns the singleton Firebase App instance for client-side usage.
 * Safe against duplicate initialization during Next.js dev hot reloads.
 * Throws a descriptive error if required NEXT_PUBLIC_FIREBASE_* variables are missing.
 */
export function getFirebaseApp(): FirebaseApp {
  if (getApps().length > 0) {
    return getApp();
  }

  const config = assertFirebaseClientConfig();
  return initializeApp(config);
}

/**
 * Returns the singleton Firebase App if all required env vars are configured,
 * or null otherwise. Useful for graceful degradation before configuration.
 */
export function getOptionalFirebaseApp(): FirebaseApp | null {
  if (getApps().length > 0) {
    return getApp();
  }

  const { config, isConfigured } = getFirebaseClientConfig();
  if (!isConfigured) {
    return null;
  }

  return initializeApp(config);
}

/**
 * Returns the modular Firebase Authentication instance.
 */
export function getFirebaseAuth(): Auth {
  return getAuth(getFirebaseApp());
}

/**
 * Returns the modular Cloud Firestore instance.
 */
export function getFirebaseDb(): Firestore {
  return getFirestore(getFirebaseApp());
}

/**
 * Convenience helper returning initialized Firebase App, Auth, and Firestore
 * instances, or null if client environment variables are not yet configured.
 */
export function getOptionalFirebaseClientServices(): FirebaseClientServices | null {
  const app = getOptionalFirebaseApp();
  if (!app) {
    return null;
  }

  return {
    app,
    auth: getAuth(app),
    db: getFirestore(app),
  };
}
