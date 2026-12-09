import { NextResponse, type NextRequest } from 'next/server';
import { isSameOriginRequest } from '@/lib/firebase/csrf';
import { revokeCurrentFirebaseSession } from '@/lib/firebase/session';

/**
 * Handles user sign out as a state-changing POST request.
 * Verifies same-origin CSRF protection, revokes Firebase refresh tokens server-side,
 * clears the session cookie, and redirects to the home page.
 */
export async function POST(request: NextRequest) {
  if (!isSameOriginRequest(request)) {
    return NextResponse.json({ error: 'Cross-origin request blocked.' }, { status: 403 });
  }

  try {
    await revokeCurrentFirebaseSession();
  } catch {
    // Gracefully handle signout even if revocation fails
  }

  const origin = new URL(request.url).origin;
  return NextResponse.redirect(new URL('/', origin), {
    status: 303, // See Other: forces a GET request on the destination
  });
}
