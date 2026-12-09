/**
 * Firebase configuration helper for LOOP.
 *
 * Provides safe access to Firebase client and server environment variables
 * without throwing during module import or Next.js build time.
 *
 * NOTE: Client-side Next.js environment variables must be accessed statically
 * (e.g. process.env.NEXT_PUBLIC_FIREBASE_API_KEY) so the bundler can inline them.
 */

export interface FirebaseClientConfig {
  apiKey: string;
  authDomain: string;
  projectId: string;
  storageBucket: string;
  messagingSenderId: string;
  appId: string;
  measurementId?: string;
}

export interface FirebaseClientConfigStatus {
  config: FirebaseClientConfig;
  isConfigured: boolean;
  missingKeys: string[];
}

export interface FirebaseAdminConfig {
  projectId: string;
  clientEmail: string;
  privateKey: string;
}

export interface FirebaseAdminConfigStatus {
  config: FirebaseAdminConfig;
  isConfigured: boolean;
  missingKeys: string[];
}

function normalizeEnvValue(value: string | undefined): string {
  return (value ?? '').trim();
}

/**
 * Returns the public Firebase Web App configuration and readiness status.
 * Never falls back to placeholder credentials.
 */
export function getFirebaseClientConfig(): FirebaseClientConfigStatus {
  const apiKey = normalizeEnvValue(process.env.NEXT_PUBLIC_FIREBASE_API_KEY);
  const authDomain = normalizeEnvValue(process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN);
  const projectId = normalizeEnvValue(process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID);
  const storageBucket = normalizeEnvValue(process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET);
  const messagingSenderId = normalizeEnvValue(process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID);
  const appId = normalizeEnvValue(process.env.NEXT_PUBLIC_FIREBASE_APP_ID);
  const measurementId = normalizeEnvValue(process.env.NEXT_PUBLIC_FIREBASE_MEASUREMENT_ID);

  const missingKeys: string[] = [];
  if (!apiKey) missingKeys.push('NEXT_PUBLIC_FIREBASE_API_KEY');
  if (!authDomain) missingKeys.push('NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN');
  if (!projectId) missingKeys.push('NEXT_PUBLIC_FIREBASE_PROJECT_ID');
  if (!appId) missingKeys.push('NEXT_PUBLIC_FIREBASE_APP_ID');

  const config: FirebaseClientConfig = {
    apiKey,
    authDomain,
    projectId,
    storageBucket,
    messagingSenderId,
    appId,
    ...(measurementId ? { measurementId } : {}),
  };

  return {
    config,
    isConfigured: missingKeys.length === 0,
    missingKeys,
  };
}

/**
 * Asserts that required Firebase Web App environment variables are set.
 */
export function assertFirebaseClientConfig(): FirebaseClientConfig {
  const { config, isConfigured, missingKeys } = getFirebaseClientConfig();

  if (!isConfigured) {
    throw new Error(
      `Firebase client configuration is incomplete. Missing environment variable(s): ${missingKeys.join(', ')}. ` +
      'Please configure them in .env.local (see .env.example).'
    );
  }

  return config;
}

/**
 * Returns the server-side Firebase Admin configuration and readiness status.
 * Handles escaped newlines (\\n) commonly used in .env files for PEM private keys.
 */
export function getFirebaseAdminConfig(): FirebaseAdminConfigStatus {
  const projectId = normalizeEnvValue(
    process.env.FIREBASE_PROJECT_ID || process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID
  );
  const clientEmail = normalizeEnvValue(process.env.FIREBASE_CLIENT_EMAIL);
  const rawPrivateKey = normalizeEnvValue(process.env.FIREBASE_PRIVATE_KEY);
  const privateKey = rawPrivateKey.replace(/\\n/g, '\n');

  const missingKeys: string[] = [];
  if (!projectId) missingKeys.push('FIREBASE_PROJECT_ID');
  if (!clientEmail) missingKeys.push('FIREBASE_CLIENT_EMAIL');
  if (!privateKey) missingKeys.push('FIREBASE_PRIVATE_KEY');

  return {
    config: {
      projectId,
      clientEmail,
      privateKey,
    },
    isConfigured: missingKeys.length === 0,
    missingKeys,
  };
}

/**
 * Asserts that Firebase Admin service account credentials are configured.
 */
export function assertFirebaseAdminConfig(): FirebaseAdminConfig {
  const { config, isConfigured, missingKeys } = getFirebaseAdminConfig();

  if (!isConfigured) {
    throw new Error(
      `Firebase Admin credentials are not configured. Missing environment variable(s): ${missingKeys.join(', ')}. ` +
      'Add your service account credentials to .env.local for server-side operations.'
    );
  }

  return config;
}
