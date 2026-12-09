import { type NextRequest } from 'next/server';
import { updateFirebaseSession } from '@/lib/firebase/proxy';

/**
 * Next.js 16 Proxy convention (renamed from middleware in v16).
 * Handles Firebase HTTP-only session cookie validation and server-level routing guards.
 */
export async function proxy(request: NextRequest) {
  return await updateFirebaseSession(request);
}

export const config = {
  matcher: [
    /*
     * Match all request paths except:
     * - _next/static (static files)
     * - _next/image (image optimization files)
     * - favicon.ico (favicon file)
     * - static image extensions (svg, png, jpg, jpeg, gif, webp)
     */
    '/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)',
  ],
};
