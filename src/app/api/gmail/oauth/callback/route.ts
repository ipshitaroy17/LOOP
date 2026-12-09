import crypto from 'node:crypto';
import { NextResponse, type NextRequest } from 'next/server';
import { getCurrentFirebaseUser } from '@/lib/firebase/session';
import {
  GMAIL_OAUTH_STATE_COOKIE,
  getGmailOAuthConfig,
} from '@/lib/gmail/config';
import { saveGmailConnection } from '@/lib/gmail/client';

function verifyOAuthState(
  cookieValue: string,
  expectedNonce: string,
  expectedUid: string
): boolean {
  const secret = process.env.GMAIL_TOKEN_ENCRYPTION_KEY?.trim() || 'fallback';
  const parts = cookieValue.split('.');
  if (parts.length !== 3) return false;
  const [nonce, uid, sig] = parts;
  if (nonce !== expectedNonce || uid !== expectedUid) return false;

  const expectedSig = crypto
    .createHmac('sha256', secret)
    .update(`${nonce}.${uid}`)
    .digest('base64url');
  const a = Buffer.from(sig);
  const b = Buffer.from(expectedSig);
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

export async function GET(request: NextRequest) {
  const user = await getCurrentFirebaseUser();
  if (!user) {
    return NextResponse.redirect(new URL('/login?redirect=/inbox', request.url));
  }

  const oauthError = request.nextUrl.searchParams.get('error');
  if (oauthError) {
    return NextResponse.redirect(
      new URL(`/inbox?error=${encodeURIComponent(oauthError)}`, request.url)
    );
  }

  const code = request.nextUrl.searchParams.get('code') || '';
  const state = request.nextUrl.searchParams.get('state') || '';
  const stateCookie = request.cookies.get(GMAIL_OAUTH_STATE_COOKIE)?.value || '';

  const redirectWithCleanup = (path: string) => {
    const res = NextResponse.redirect(new URL(path, request.url));
    res.cookies.set(GMAIL_OAUTH_STATE_COOKIE, '', {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      path: '/',
      maxAge: 0,
    });
    return res;
  };

  if (!code || !state || !verifyOAuthState(stateCookie, state, user.uid)) {
    return redirectWithCleanup('/inbox?error=invalid_state');
  }

  const cfg = getGmailOAuthConfig(request.nextUrl.origin);
  if (!cfg.isConfigured) {
    return redirectWithCleanup('/inbox?error=gmail_not_configured');
  }

  try {
    const tokenRes = await fetch('https://oauth2.googleapis.com/token', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        code,
        client_id: cfg.clientId,
        client_secret: cfg.clientSecret,
        redirect_uri: cfg.redirectUri,
        grant_type: 'authorization_code',
      }),
    });

    if (!tokenRes.ok) {
      return redirectWithCleanup('/inbox?error=token_exchange_failed');
    }

    const tokens = (await tokenRes.json()) as {
      access_token?: string;
      refresh_token?: string;
      expires_in?: number;
    };

    if (!tokens.access_token || !tokens.refresh_token) {
      return redirectWithCleanup('/inbox?error=missing_refresh_token');
    }

    const userInfoRes = await fetch(
      'https://www.googleapis.com/oauth2/v2/userinfo',
      {
        headers: { Authorization: `Bearer ${tokens.access_token}` },
      }
    );

    const userInfo = userInfoRes.ok
      ? ((await userInfoRes.json()) as { email?: string })
      : {};

    await saveGmailConnection({
      uid: user.uid,
      email: userInfo.email || user.email || 'Connected Gmail',
      accessToken: tokens.access_token,
      refreshToken: tokens.refresh_token,
      expiresInSeconds: tokens.expires_in ?? 3600,
    });

    return redirectWithCleanup('/inbox?connected=1');
  } catch {
    return redirectWithCleanup('/inbox?error=oauth_callback_error');
  }
}
