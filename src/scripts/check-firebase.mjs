#!/usr/bin/env node

/**
 * LOOP — Firebase Configuration & Connectivity Check (CLI)
 *
 * Verifies local .env.local Firebase variables, Firebase Admin initialization,
 * Cloud Firestore connectivity, and Firebase Auth authorized domains without
 * ever printing secret keys or credentials.
 */

import { readFileSync, existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { cert, getApps, initializeApp } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import { getFirestore } from 'firebase-admin/firestore';

function loadEnvLocal() {
  const envPath = resolve(process.cwd(), '.env.local');
  if (!existsSync(envPath)) {
    return false;
  }

  const content = readFileSync(envPath, 'utf8');
  for (const line of content.split('\n')) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const eqIdx = trimmed.indexOf('=');
    if (eqIdx === -1) continue;

    const key = trimmed.slice(0, eqIdx).trim();
    let val = trimmed.slice(eqIdx + 1).trim();
    if (
      (val.startsWith('"') && val.endsWith('"')) ||
      (val.startsWith("'") && val.endsWith("'"))
    ) {
      val = val.slice(1, -1);
    }

    if (!process.env[key]) {
      process.env[key] = val;
    }
  }
  return true;
}

async function main() {
  console.log('\n========================================');
  console.log('   LOOP — Firebase Configuration Check');
  console.log('========================================\n');

  const hasEnvLocal = loadEnvLocal();
  if (!hasEnvLocal) {
    console.log('Status: [MISSING .env.local]');
    console.log('Create .env.local from .env.example first.\n');
    process.exitCode = 1;
    return;
  }

  const clientVars = [
    'NEXT_PUBLIC_FIREBASE_API_KEY',
    'NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN',
    'NEXT_PUBLIC_FIREBASE_PROJECT_ID',
    'NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET',
    'NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID',
    'NEXT_PUBLIC_FIREBASE_APP_ID',
  ];

  const adminVars = [
    'FIREBASE_PROJECT_ID',
    'FIREBASE_CLIENT_EMAIL',
    'FIREBASE_PRIVATE_KEY',
  ];

  console.log('1. Environment Variables:');
  let missingCount = 0;

  for (const name of [...clientVars, ...adminVars]) {
    const isSet = Boolean((process.env[name] || '').trim());
    if (!isSet) missingCount += 1;
    console.log(`   - ${name}: ${isSet ? '[SET]' : '[MISSING]'}`);
  }

  const measurementIdSet = Boolean((process.env.NEXT_PUBLIC_FIREBASE_MEASUREMENT_ID || '').trim());
  console.log(`   - NEXT_PUBLIC_FIREBASE_MEASUREMENT_ID (optional): ${measurementIdSet ? '[SET]' : '[NOT SET]'}`);

  if (missingCount > 0) {
    console.log(`\nStatus: [INCOMPLETE] ${missingCount} required Firebase variable(s) missing in .env.local.\n`);
    process.exitCode = 1;
    return;
  }

  const projectId = (process.env.FIREBASE_PROJECT_ID || '').trim();
  const clientEmail = (process.env.FIREBASE_CLIENT_EMAIL || '').trim();
  const privateKey = (process.env.FIREBASE_PRIVATE_KEY || '').trim().replace(/\\n/g, '\n');

  let app;
  try {
    app = getApps().length > 0
      ? getApps()[0]
      : initializeApp({
          credential: cert({ projectId, clientEmail, privateKey }),
        });
    console.log('\n2. Firebase Admin SDK: [INITIALIZED]');
  } catch (err) {
    console.log('\n2. Firebase Admin SDK: [FAILED]');
    console.log(`   Reason: ${err instanceof Error ? err.message : String(err)}\n`);
    process.exitCode = 1;
    return;
  }

  // 3. Check Cloud Firestore
  try {
    const db = getFirestore(app);
    await db.collection('users').limit(1).get();
    console.log('3. Cloud Firestore: [CONNECTED]');
  } catch (err) {
    console.log('3. Cloud Firestore: [ERROR]');
    console.log(`   Reason: ${err instanceof Error ? err.message : String(err)}`);
    console.log('   Verify Cloud Firestore is created/enabled in Firebase Console.\n');
    process.exitCode = 1;
  }

  // 4. Check Authorized Domains
  try {
    const auth = getAuth(app);
    const projectConfig = await auth.projectConfigManager().getProjectConfig();
    const domains = projectConfig.authorizedDomains || [];
    const hasLocalhost = domains.includes('localhost');
    console.log(`4. Auth Authorized Domains: ${domains.join(', ') || '(none)'}`);
    console.log(`   - localhost authorized: ${hasLocalhost ? '[YES]' : '[NO — add localhost in Firebase Console]'}`);
    if (!hasLocalhost) process.exitCode = 1;
  } catch (err) {
    console.log('4. Auth Authorized Domains: [UNABLE TO CHECK]');
    console.log(`   Reason: ${err instanceof Error ? err.message : String(err)}`);
    console.log('   Verify in Firebase Console -> Authentication -> Settings -> Authorized domains.');
  }

  console.log('');
}

main();
