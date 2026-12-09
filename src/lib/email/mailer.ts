import crypto from 'node:crypto';

export interface SendEmailInput {
  to: string;
  subject: string;
  html: string;
  text: string;
  unsubscribeUrl?: string;
}

export interface SendEmailResult {
  sent: boolean;
  configured: boolean;
  id?: string;
  reason?: string;
}

function getHmacSecret(): string {
  return (
    process.env.EMAIL_UNSUBSCRIBE_SECRET?.trim() ||
    process.env.GMAIL_TOKEN_ENCRYPTION_KEY?.trim() ||
    process.env.FIREBASE_PRIVATE_KEY?.slice(0, 64) ||
    ''
  );
}

export function createUnsubscribeToken(uid: string): string | null {
  const secret = getHmacSecret();
  if (!secret || !uid) return null;
  const sig = crypto.createHmac('sha256', secret).update(uid).digest('hex');
  return `${Buffer.from(uid, 'utf8').toString('base64url')}.${sig}`;
}

export function verifyUnsubscribeToken(token: string): string | null {
  const secret = getHmacSecret();
  if (!secret || !token || !token.includes('.')) return null;

  const [b64Uid, sig] = token.split('.');
  if (!b64Uid || !sig) return null;

  try {
    const uid = Buffer.from(b64Uid, 'base64url').toString('utf8');
    const expected = crypto.createHmac('sha256', secret).update(uid).digest('hex');
    const sigBuf = Buffer.from(sig, 'hex');
    const expBuf = Buffer.from(expected, 'hex');
    if (sigBuf.length !== expBuf.length) return null;
    if (!crypto.timingSafeEqual(sigBuf, expBuf)) return null;
    return uid;
  } catch {
    return null;
  }
}

export function isTransactionalEmailConfigured(): boolean {
  return Boolean(
    process.env.RESEND_API_KEY?.trim() && process.env.EMAIL_FROM?.trim()
  );
}

/**
 * Sends a transactional email via Resend HTTP API.
 * Never fakes delivery if API key or verified sender is missing.
 */
export async function sendTransactionalEmail(
  input: SendEmailInput
): Promise<SendEmailResult> {
  const apiKey = process.env.RESEND_API_KEY?.trim();
  const from = process.env.EMAIL_FROM?.trim();

  if (!apiKey || !from) {
    return {
      sent: false,
      configured: false,
      reason: 'RESEND_API_KEY or EMAIL_FROM is not configured.',
    };
  }

  try {
    const headers: Record<string, string> = {};
    if (input.unsubscribeUrl) {
      headers['List-Unsubscribe'] = `<${input.unsubscribeUrl}>`;
    }

    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from,
        to: [input.to],
        subject: input.subject,
        html: input.html,
        text: input.text,
        headers,
      }),
    });

    if (!res.ok) {
      const errText = await res.text().catch(() => '');
      return {
        sent: false,
        configured: true,
        reason: `Email provider returned ${res.status}: ${errText.slice(0, 160)}`,
      };
    }

    const data = (await res.json()) as { id?: string };
    return { sent: true, configured: true, id: data.id };
  } catch (err) {
    return {
      sent: false,
      configured: true,
      reason: err instanceof Error ? err.message : 'Network error sending email.',
    };
  }
}
