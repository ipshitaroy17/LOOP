'use server';

import { redirect } from 'next/navigation';
import { revokeCurrentFirebaseSession } from '@/lib/firebase/session';

export interface AuthActionResult {
  success: boolean;
  error?: string;
  fieldErrors?: Record<string, string>;
  confirmationRequired?: boolean;
  email?: string;
}

/**
 * Server Action: Revokes the user's Firebase session server-side,
 * clears the HTTP-only session cookie, and redirects to the landing page.
 */
export async function signOutAction(): Promise<void> {
  try {
    await revokeCurrentFirebaseSession();
  } catch {
    // Ignore signout error if session already cleared
  }
  redirect('/');
}
