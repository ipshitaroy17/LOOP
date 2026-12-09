export const GMAIL_OAUTH_SCOPES = [
  'https://www.googleapis.com/auth/gmail.readonly',
  'https://www.googleapis.com/auth/gmail.send',
  'https://www.googleapis.com/auth/userinfo.email',
] as const;

export const GMAIL_OAUTH_STATE_COOKIE = 'loop_gmail_oauth_state';

export interface GmailOAuthConfig {
  clientId: string;
  clientSecret: string;
  redirectUri: string;
  encryptionKeyConfigured: boolean;
  isConfigured: boolean;
}

export function getGmailOAuthConfig(originOverride?: string): GmailOAuthConfig {
  const clientId = process.env.GOOGLE_OAUTH_CLIENT_ID?.trim() || '';
  const clientSecret = process.env.GOOGLE_OAUTH_CLIENT_SECRET?.trim() || '';
  const baseUrl =
    process.env.NEXT_PUBLIC_APP_URL?.trim() ||
    originOverride ||
    'http://localhost:3000';
  const redirectUri =
    process.env.GOOGLE_OAUTH_REDIRECT_URI?.trim() ||
    `${baseUrl.replace(/\/$/, '')}/api/gmail/oauth/callback`;
  const encryptionKeyConfigured = Boolean(
    process.env.GMAIL_TOKEN_ENCRYPTION_KEY?.trim()
  );

  return {
    clientId,
    clientSecret,
    redirectUri,
    encryptionKeyConfigured,
    isConfigured: Boolean(clientId && clientSecret && encryptionKeyConfigured),
  };
}
