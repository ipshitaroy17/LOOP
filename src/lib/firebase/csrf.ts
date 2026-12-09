import type { NextRequest } from 'next/server';

/**
 * Validates that a state-changing request (POST / DELETE) originates from the same site/origin.
 * Provides defense-in-depth CSRF protection alongside SameSite=Lax cookies.
 */
export function isSameOriginRequest(request: NextRequest): boolean {
  const secFetchSite = request.headers.get('sec-fetch-site');
  if (secFetchSite === 'cross-site') {
    return false;
  }

  const origin = request.headers.get('origin');
  if (origin) {
    try {
      const originHost = new URL(origin).host;
      const expectedHost =
        request.headers.get('x-forwarded-host') ||
        request.headers.get('host') ||
        request.nextUrl.host;

      if (expectedHost && originHost !== expectedHost) {
        return false;
      }
    } catch {
      return false;
    }
  }

  return true;
}
