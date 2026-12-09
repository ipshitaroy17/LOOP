import crypto from 'node:crypto';
import { NextResponse, type NextRequest } from 'next/server';
import { getCurrentFirebaseUser } from '@/lib/firebase/session';
import {
  GMAIL_OAUTH_SCOPES,
  GMAIL_OAUTH_STATE_COOKIE,
  getGmailOAuthConfig,
} from '@/lib/gmail/config';

function signOAuthState(nonce: string, uid: string): string {
  const secret = process.env.GMAIL_TOKEN_ENCRYPTION_KEY?.trim() || 'fallback';
  const payload = `${nonce}.${uid}`;
  const sig = crypto.createHmac('sha256', secret).update(payload).digest('base64url');
  return `${payload}.${sig}`;
}

export async function GET(request: NextRequest) {
  const user = await getCurrentFirebaseUser();
  if (!user) {
    return NextResponse.redirect(new URL('/login?redirect=/inbox', request.url));
  }

  const cfg = getGmailOAuthConfig(request.nextUrl.origin);
  if (!cfg.isConfigured) {
    return NextResponse.redirect(
      new URL('/inbox?error=gmail_not_configured', request.url)
    );
  }

  const nonce = crypto.randomBytes(24).toString('base64url');
  const signedState = signOAuthState(nonce, user.uid);

  const authUrl = new URL('https://accounts.google.com/o/oauth2/v2/auth');
  authUrl.searchParams.set('client_id', cfg.clientId);
  authUrl.searchParams.set('redirect_uri', cfg.redirectUri);
  authUrl.searchParams.set('response_type', 'code');
  authUrl.searchParams.set('scope', GMAIL_OAUTH_SCOPES.join(' '));
  authUrl.searchParams.set('access_type', 'offline');
  authUrl.searchParams.set('prompt', 'consent');
  authUrl.searchParams.set('include_granted_scopes', 'true');
  authUrl.searchParams.set('state', nonce);

  const response = NextResponse.redirect(authUrl);
  response.cookies.set(GMAIL_OAUTH_STATE_COOKIE, signedState, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
    maxAge: 600,
  });

  return response;
}
