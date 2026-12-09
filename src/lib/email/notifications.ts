import { getAuth } from 'firebase-admin/auth';
import { getFirestore } from 'firebase-admin/firestore';
import { getOptionalFirebaseAdminApp } from '@/lib/firebase/admin';
import {
  createUnsubscribeToken,
  isTransactionalEmailConfigured,
  sendTransactionalEmail,
} from './mailer';
import {
  buildActivityNotificationEmail,
  buildVerificationEmail,
  buildWelcomeEmail,
} from './templates';

function getAppUrl(): string {
  return process.env.NEXT_PUBLIC_APP_URL?.trim() || 'http://localhost:3000';
}

export async function sendWelcomeEmailIfNeeded(params: {
  uid: string;
  email: string | null;
  displayName: string | null;
  isNewUser?: boolean;
}): Promise<{ sent: boolean; skipped?: boolean; reason?: string }> {
  if (!params.email) {
    return { sent: false, skipped: true, reason: 'No authenticated email address.' };
  }

  if (!isTransactionalEmailConfigured()) {
    console.warn(
      '[welcome-email] Skipping welcome email: RESEND_API_KEY or EMAIL_FROM is not configured.'
    );
    return {
      sent: false,
      skipped: true,
      reason: 'RESEND_API_KEY or EMAIL_FROM is not configured.',
    };
  }

  const adminApp = getOptionalFirebaseAdminApp();
  if (!adminApp) {
    return { sent: false, skipped: true, reason: 'Firebase Admin unavailable.' };
  }

  const db = getFirestore(adminApp);
  const userRef = db.collection('users').doc(params.uid);

  try {
    // Atomically claim the right to send the welcome email so concurrent logins
    // or repeated Google sign-ins never send duplicates.
    const claimResult = await db.runTransaction(async (tx) => {
      const snap = await tx.get(userRef);
      const data = snap.data() ?? {};

      if (data.welcome_email_sent === true || data.welcome_email_status === 'sent') {
        return { shouldSend: false, reason: 'already_sent' };
      }

      // Guard against concurrent duplicate requests within 60 seconds
      if (data.welcome_email_status === 'sending' && typeof data.welcome_email_attempted_at === 'string') {
        const ageMs = Date.now() - Date.parse(data.welcome_email_attempted_at);
        if (!Number.isNaN(ageMs) && ageMs < 60_000) {
          return { shouldSend: false, reason: 'send_in_progress' };
        }
      }

      tx.set(
        userRef,
        {
          welcome_email_status: 'sending',
          welcome_email_attempted_at: new Date().toISOString(),
        },
        { merge: true }
      );
      return { shouldSend: true };
    });

    if (!claimResult.shouldSend) {
      return { sent: false, skipped: true, reason: claimResult.reason };
    }

    const appUrl = getAppUrl();
    const content = buildWelcomeEmail({
      displayName: params.displayName,
      appUrl,
    });

    const result = await sendTransactionalEmail({
      to: params.email,
      ...content,
    });

    if (result.sent) {
      await userRef.set(
        {
          welcome_email_sent: true,
          welcome_email_status: 'sent',
          welcome_email_sent_at: new Date().toISOString(),
          welcome_email_id: result.id ?? null,
          welcome_email_last_error: null,
        },
        { merge: true }
      );
      console.info(`[welcome-email] Sent welcome email to uid=${params.uid} (id=${result.id ?? 'n/a'}).`);
      return { sent: true };
    }

    // Mark failed so a future sign-in can safely retry
    await userRef.set(
      {
        welcome_email_sent: false,
        welcome_email_status: 'failed',
        welcome_email_last_error: result.reason ?? 'Delivery failed',
      },
      { merge: true }
    );
    console.error(`[welcome-email] Delivery failed for uid=${params.uid}: ${result.reason ?? 'unknown'}`);
    return { sent: false, reason: result.reason };
  } catch (err) {
    console.error('[welcome-email] Unexpected error:', err);
    return {
      sent: false,
      reason: err instanceof Error ? err.message : 'Unexpected welcome email error',
    };
  }
}

export async function sendEmailVerificationForUser(params: {
  uid: string;
  email: string;
  displayName: string | null;
}): Promise<{ sent: boolean; configured: boolean; reason?: string }> {
  if (!isTransactionalEmailConfigured()) {
    return {
      sent: false,
      configured: false,
      reason: 'RESEND_API_KEY and EMAIL_FROM must be configured to send verification emails.',
    };
  }

  const adminApp = getOptionalFirebaseAdminApp();
  if (!adminApp) {
    return { sent: false, configured: false, reason: 'Firebase Admin unavailable.' };
  }

  try {
    const auth = getAuth(adminApp);
    const verificationLink = await auth.generateEmailVerificationLink(params.email, {
      url: `${getAppUrl()}/dashboard`,
    });

    const content = buildVerificationEmail({
      displayName: params.displayName || params.email.split('@')[0],
      verificationLink,
    });

    return await sendTransactionalEmail({
      to: params.email,
      ...content,
    });
  } catch (err) {
    return {
      sent: false,
      configured: true,
      reason: err instanceof Error ? err.message : 'Failed to generate verification link.',
    };
  }
}

export async function sendOptionalActivityEmail(params: {
  uid: string;
  title: string;
  message: string;
  actionPath?: string;
}): Promise<{ sent: boolean; skipped?: boolean; reason?: string }> {
  if (!isTransactionalEmailConfigured()) {
    return { sent: false, reason: 'Transactional email not configured.' };
  }

  const adminApp = getOptionalFirebaseAdminApp();
  if (!adminApp) return { sent: false, reason: 'Database unavailable.' };

  const db = getFirestore(adminApp);
  const userDoc = await db.collection('users').doc(params.uid).get();
  const data = userDoc.data();
  if (!data || !data.email) return { sent: false, skipped: true };

  if (data.email_unsubscribed === true || data.settings?.reminders === false) {
    return { sent: false, skipped: true, reason: 'User opted out of notifications.' };
  }

  const token = createUnsubscribeToken(params.uid);
  const appUrl = getAppUrl();
  const unsubscribeUrl = token
    ? `${appUrl}/api/email/unsubscribe?token=${encodeURIComponent(token)}`
    : `${appUrl}/settings`;

  const content = buildActivityNotificationEmail({
    displayName: typeof data.display_name === 'string' ? data.display_name : 'Maker',
    title: params.title,
    message: params.message,
    actionUrl: `${appUrl}${params.actionPath || '/dashboard'}`,
    unsubscribeUrl,
  });

  const res = await sendTransactionalEmail({
    to: String(data.email),
    ...content,
    unsubscribeUrl,
  });

  return { sent: res.sent, reason: res.reason };
}
