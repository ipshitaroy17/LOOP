import { cert, getApps, initializeApp, type App } from 'firebase-admin/app';
import { getAuth, type Auth } from 'firebase-admin/auth';
import { getFirestore, type Firestore } from 'firebase-admin/firestore';
import { assertFirebaseAdminConfig, getFirebaseAdminConfig } from './config';

/**
 * Server-side Firebase Admin initialization module.
 *
 * Prepared for secure Server Actions, Route Handlers, and session verification.
 * Credentials are read lazily from environment variables and are NOT configured
 * at module load time so builds and imports remain safe without active secrets.
 *
 * IMPORTANT: Never import this module into Client Components.
 */

const ADMIN_APP_NAME = 'loop-admin';

function assertServerEnvironment(): void {
  if (typeof window !== 'undefined') {
    throw new Error('src/lib/firebase/admin.ts must only be used on the server.');
  }
}

function findAdminApp(): App | undefined {
  assertServerEnvironment();
  return getApps().find((app) => app.name === ADMIN_APP_NAME);
}

/**
 * Returns the singleton Firebase Admin App instance.
 * Safe against duplicate initialization during Next.js development hot reloads.
 * Throws a clear error if service account credentials are not configured.
 */
export function getFirebaseAdminApp(): App {
  const existing = findAdminApp();
  if (existing) {
    return existing;
  }

  const { projectId, clientEmail, privateKey } = assertFirebaseAdminConfig();

  return initializeApp(
    {
      credential: cert({
        projectId,
        clientEmail,
        privateKey,
      }),
    },
    ADMIN_APP_NAME
  );
}

/**
 * Returns the singleton Firebase Admin App if service account credentials
 * are configured, or null otherwise.
 */
export function getOptionalFirebaseAdminApp(): App | null {
  const existing = findAdminApp();
  if (existing) {
    return existing;
  }

  const { config, isConfigured } = getFirebaseAdminConfig();
  if (!isConfigured) {
    return null;
  }

  return initializeApp(
    {
      credential: cert({
        projectId: config.projectId,
        clientEmail: config.clientEmail,
        privateKey: config.privateKey,
      }),
    },
    ADMIN_APP_NAME
  );
}

/**
 * Returns the Firebase Admin Auth instance for server-side token/session operations.
 */
export function getFirebaseAdminAuth(): Auth {
  return getAuth(getFirebaseAdminApp());
}

/**
 * Returns the Firebase Admin Firestore instance for privileged server-side operations.
 */
export function getFirebaseAdminDb(): Firestore {
  return getFirestore(getFirebaseAdminApp());
}
