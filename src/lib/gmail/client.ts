import { getFirestore } from 'firebase-admin/firestore';
import { getOptionalFirebaseAdminApp } from '@/lib/firebase/admin';
import { getGmailOAuthConfig } from './config';
import { decryptToken, encryptToken } from './crypto';

export interface GmailConnectionStatus {
  configured: boolean;
  connected: boolean;
  status: 'disconnected' | 'connected' | 'revoked';
  email: string | null;
}

export interface GmailMessageSummary {
  id: string;
  threadId: string;
  snippet: string;
  subject: string;
  from: string;
  date: string;
  unread: boolean;
}

export interface GmailMessageDetail extends GmailMessageSummary {
  to: string;
  messageIdHeader: string;
  referencesHeader: string;
  bodyText: string;
}

interface StoredGmailDoc {
  user_id: string;
  gmail_email: string;
  encrypted_access_token: string;
  encrypted_refresh_token: string;
  expires_at: number;
  status: 'connected' | 'revoked';
  updated_at: string;
}

export async function getGmailConnectionStatus(
  uid: string
): Promise<GmailConnectionStatus> {
  const cfg = getGmailOAuthConfig();
  const adminApp = getOptionalFirebaseAdminApp();
  if (!adminApp) {
    return {
      configured: cfg.isConfigured,
      connected: false,
      status: 'disconnected',
      email: null,
    };
  }

  try {
    const db = getFirestore(adminApp);
    const snap = await db.collection('gmail_connections').doc(uid).get();
    if (!snap.exists) {
      return {
        configured: cfg.isConfigured,
        connected: false,
        status: 'disconnected',
        email: null,
      };
    }

    const d = snap.data() as Partial<StoredGmailDoc>;
    const status = d.status === 'revoked' ? 'revoked' : 'connected';
    return {
      configured: cfg.isConfigured,
      connected: status === 'connected',
      status,
      email: typeof d.gmail_email === 'string' ? d.gmail_email : null,
    };
  } catch {
    return {
      configured: cfg.isConfigured,
      connected: false,
      status: 'disconnected',
      email: null,
    };
  }
}

export async function saveGmailConnection(params: {
  uid: string;
  email: string;
  accessToken: string;
  refreshToken: string;
  expiresInSeconds: number;
}): Promise<void> {
  const adminApp = getOptionalFirebaseAdminApp();
  if (!adminApp) throw new Error('Firebase Admin unavailable.');

  const db = getFirestore(adminApp);
  const now = Date.now();
  const payload: StoredGmailDoc = {
    user_id: params.uid,
    gmail_email: params.email,
    encrypted_access_token: encryptToken(params.accessToken),
    encrypted_refresh_token: encryptToken(params.refreshToken),
    expires_at: now + Math.max(60, params.expiresInSeconds) * 1000,
    status: 'connected',
    updated_at: new Date(now).toISOString(),
  };

  await db.collection('gmail_connections').doc(params.uid).set(payload, { merge: true });
}

export async function getValidGmailAccessToken(uid: string): Promise<{
  accessToken?: string;
  email?: string;
  error?: 'NOT_CONNECTED' | 'RECONNECT_REQUIRED' | 'NOT_CONFIGURED';
}> {
  const cfg = getGmailOAuthConfig();
  if (!cfg.isConfigured) return { error: 'NOT_CONFIGURED' };

  const adminApp = getOptionalFirebaseAdminApp();
  if (!adminApp) return { error: 'NOT_CONFIGURED' };

  const db = getFirestore(adminApp);
  const docRef = db.collection('gmail_connections').doc(uid);
  const snap = await docRef.get();
  if (!snap.exists) return { error: 'NOT_CONNECTED' };

  const data = snap.data() as Partial<StoredGmailDoc>;
  if (data.status === 'revoked' || !data.encrypted_refresh_token) {
    return { error: 'RECONNECT_REQUIRED', email: data.gmail_email };
  }

  let accessToken = '';
  let refreshToken = '';
  try {
    accessToken = data.encrypted_access_token
      ? decryptToken(data.encrypted_access_token)
      : '';
    refreshToken = decryptToken(data.encrypted_refresh_token);
  } catch {
    await docRef.set({ status: 'revoked', updated_at: new Date().toISOString() }, { merge: true });
    return { error: 'RECONNECT_REQUIRED', email: data.gmail_email };
  }

  if (accessToken && typeof data.expires_at === 'number' && Date.now() < data.expires_at - 60_000) {
    return { accessToken, email: data.gmail_email };
  }

  // Refresh the access token using the stored refresh token
  const tokenRes = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      client_id: cfg.clientId,
      client_secret: cfg.clientSecret,
      refresh_token: refreshToken,
      grant_type: 'refresh_token',
    }),
  });

  if (!tokenRes.ok) {
    const errBody = (await tokenRes.json().catch(() => ({}))) as { error?: string };
    if (errBody.error === 'invalid_grant') {
      await docRef.set({ status: 'revoked', updated_at: new Date().toISOString() }, { merge: true });
    }
    return { error: 'RECONNECT_REQUIRED', email: data.gmail_email };
  }

  const tokenData = (await tokenRes.json()) as {
    access_token?: string;
    expires_in?: number;
  };
  if (!tokenData.access_token) {
    return { error: 'RECONNECT_REQUIRED', email: data.gmail_email };
  }

  await docRef.set(
    {
      encrypted_access_token: encryptToken(tokenData.access_token),
      expires_at: Date.now() + (tokenData.expires_in ?? 3600) * 1000,
      status: 'connected',
      updated_at: new Date().toISOString(),
    },
    { merge: true }
  );

  return { accessToken: tokenData.access_token, email: data.gmail_email };
}

export async function disconnectGmailConnection(uid: string): Promise<void> {
  const adminApp = getOptionalFirebaseAdminApp();
  if (!adminApp) return;

  const db = getFirestore(adminApp);
  const docRef = db.collection('gmail_connections').doc(uid);
  const snap = await docRef.get();

  if (snap.exists) {
    const d = snap.data() as Partial<StoredGmailDoc>;
    const tokenToRevoke =
      (d.encrypted_refresh_token && decryptSafe(d.encrypted_refresh_token)) ||
      (d.encrypted_access_token && decryptSafe(d.encrypted_access_token));

    if (tokenToRevoke) {
      await fetch(
        `https://oauth2.googleapis.com/revoke?token=${encodeURIComponent(tokenToRevoke)}`,
        { method: 'POST' }
      ).catch(() => undefined);
    }
    await docRef.delete();
  }
}

function decryptSafe(cipherText: string): string | null {
  try {
    return decryptToken(cipherText);
  } catch {
    return null;
  }
}

function getHeader(
  headers: Array<{ name?: string; value?: string }> | undefined,
  name: string
): string {
  const found = headers?.find(
    (h) => h.name?.toLowerCase() === name.toLowerCase()
  );
  return found?.value || '';
}

function decodeBase64Url(input: string): string {
  const normalized = input.replace(/-/g, '+').replace(/_/g, '/');
  return Buffer.from(normalized, 'base64').toString('utf8');
}

interface GmailPayloadPart {
  mimeType?: string;
  body?: { data?: string };
  parts?: GmailPayloadPart[];
}

function extractBodyText(payload?: GmailPayloadPart): string {
  if (!payload) return '';
  if (payload.mimeType === 'text/plain' && payload.body?.data) {
    return decodeBase64Url(payload.body.data);
  }
  if (Array.isArray(payload.parts)) {
    for (const part of payload.parts) {
      const plain = extractBodyText(part);
      if (plain) return plain;
    }
  }
  if (payload.mimeType === 'text/html' && payload.body?.data) {
    const html = decodeBase64Url(payload.body.data);
    return html.replace(/<style[\s\S]*?<\/style>/gi, '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
  }
  if (payload.body?.data) {
    return decodeBase64Url(payload.body.data);
  }
  return '';
}

export async function listGmailMessages(
  uid: string,
  query = ''
): Promise<{
  messages?: GmailMessageSummary[];
  error?: string;
  reconnectRequired?: boolean;
}> {
  const auth = await getValidGmailAccessToken(uid);
  if (!auth.accessToken) {
    return {
      error:
        auth.error === 'RECONNECT_REQUIRED'
          ? 'Your Gmail authorization expired or was revoked. Please reconnect.'
          : 'Gmail is not connected.',
      reconnectRequired: auth.error === 'RECONNECT_REQUIRED',
    };
  }

  const params = new URLSearchParams({ maxResults: '20' });
  if (query.trim()) {
    params.set('q', query.trim());
  }

  const listRes = await fetch(
    `https://gmail.googleapis.com/gmail/v1/users/me/messages?${params.toString()}`,
    {
      headers: { Authorization: `Bearer ${auth.accessToken}` },
      cache: 'no-store',
    }
  );

  if (listRes.status === 401 || listRes.status === 403) {
    return {
      error: 'Gmail permission expired or revoked. Please reconnect your account.',
      reconnectRequired: true,
    };
  }

  if (!listRes.ok) {
    return { error: 'Failed to load Gmail inbox.' };
  }

  const listData = (await listRes.json()) as {
    messages?: Array<{ id: string; threadId: string }>;
  };

  const rawItems = listData.messages ?? [];
  const details = await Promise.all(
    rawItems.slice(0, 15).map(async (item): Promise<GmailMessageSummary | null> => {
      const msgRes = await fetch(
        `https://gmail.googleapis.com/gmail/v1/users/me/messages/${encodeURIComponent(item.id)}?format=metadata&metadataHeaders=Subject&metadataHeaders=From&metadataHeaders=Date`,
        {
          headers: { Authorization: `Bearer ${auth.accessToken}` },
          cache: 'no-store',
        }
      );
      if (!msgRes.ok) return null;
      const msg = (await msgRes.json()) as {
        id: string;
        threadId: string;
        snippet?: string;
        labelIds?: string[];
        payload?: { headers?: Array<{ name?: string; value?: string }> };
      };
      return {
        id: msg.id,
        threadId: msg.threadId,
        snippet: msg.snippet || '',
        subject: getHeader(msg.payload?.headers, 'Subject') || '(No subject)',
        from: getHeader(msg.payload?.headers, 'From') || 'Unknown sender',
        date: getHeader(msg.payload?.headers, 'Date'),
        unread: Array.isArray(msg.labelIds) && msg.labelIds.includes('UNREAD'),
      };
    })
  );

  return {
    messages: details.filter((m): m is GmailMessageSummary => m !== null),
  };
}

export async function getGmailMessageDetail(
  uid: string,
  messageId: string
): Promise<{
  message?: GmailMessageDetail;
  error?: string;
  reconnectRequired?: boolean;
}> {
  const auth = await getValidGmailAccessToken(uid);
  if (!auth.accessToken) {
    return {
      error: 'Gmail is not connected or needs reconnection.',
      reconnectRequired: auth.error === 'RECONNECT_REQUIRED',
    };
  }

  const res = await fetch(
    `https://gmail.googleapis.com/gmail/v1/users/me/messages/${encodeURIComponent(messageId)}?format=full`,
    {
      headers: { Authorization: `Bearer ${auth.accessToken}` },
      cache: 'no-store',
    }
  );

  if (res.status === 401 || res.status === 403) {
    return {
      error: 'Gmail permission expired or revoked. Please reconnect.',
      reconnectRequired: true,
    };
  }

  if (!res.ok) {
    return { error: 'Unable to load message.' };
  }

  const msg = (await res.json()) as {
    id: string;
    threadId: string;
    snippet?: string;
    labelIds?: string[];
    payload?: GmailPayloadPart & {
      headers?: Array<{ name?: string; value?: string }>;
    };
  };

  const headers = msg.payload?.headers;
  return {
    message: {
      id: msg.id,
      threadId: msg.threadId,
      snippet: msg.snippet || '',
      subject: getHeader(headers, 'Subject') || '(No subject)',
      from: getHeader(headers, 'From') || 'Unknown sender',
      to: getHeader(headers, 'To'),
      date: getHeader(headers, 'Date'),
      messageIdHeader: getHeader(headers, 'Message-ID'),
      referencesHeader: getHeader(headers, 'References'),
      unread: Array.isArray(msg.labelIds) && msg.labelIds.includes('UNREAD'),
      bodyText: extractBodyText(msg.payload) || msg.snippet || '',
    },
  };
}

export async function sendGmailMessage(
  uid: string,
  input: {
    to: string;
    subject: string;
    body: string;
    threadId?: string;
    inReplyTo?: string;
    references?: string;
  }
): Promise<{ success: boolean; id?: string; error?: string; reconnectRequired?: boolean }> {
  const auth = await getValidGmailAccessToken(uid);
  if (!auth.accessToken) {
    return {
      success: false,
      error: 'Gmail is not connected or needs reconnection.',
      reconnectRequired: auth.error === 'RECONNECT_REQUIRED',
    };
  }

  const cleanTo = input.to.replace(/[\r\n]/g, '').trim();
  const cleanSubject = input.subject.replace(/[\r\n]/g, '').trim();
  if (!cleanTo || !cleanSubject || !input.body.trim()) {
    return { success: false, error: 'Recipient, subject, and message body are required.' };
  }

  const lines = [
    `To: ${cleanTo}`,
    `Subject: ${cleanSubject}`,
    'MIME-Version: 1.0',
    'Content-Type: text/plain; charset="UTF-8"',
  ];
  if (input.inReplyTo) {
    lines.push(`In-Reply-To: ${input.inReplyTo.replace(/[\r\n]/g, '')}`);
  }
  if (input.references) {
    lines.push(`References: ${input.references.replace(/[\r\n]/g, '')}`);
  }
  lines.push('', input.body);

  const raw = Buffer.from(lines.join('\r\n'), 'utf8').toString('base64url');
  const payload: Record<string, string> = { raw };
  if (input.threadId) {
    payload.threadId = input.threadId;
  }

  const res = await fetch(
    'https://gmail.googleapis.com/gmail/v1/users/me/messages/send',
    {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${auth.accessToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(payload),
    }
  );

  if (res.status === 401 || res.status === 403) {
    return {
      success: false,
      error: 'Gmail send permission expired or revoked. Please reconnect.',
      reconnectRequired: true,
    };
  }

  if (!res.ok) {
    return { success: false, error: 'Failed to send email through Gmail.' };
  }

  const sent = (await res.json()) as { id?: string };
  return { success: true, id: sent.id };
}
