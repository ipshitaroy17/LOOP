import { NextResponse, type NextRequest } from 'next/server';
import { isSameOriginRequest } from '@/lib/firebase/csrf';
import { getCurrentFirebaseUser } from '@/lib/firebase/session';
import { sendEmailVerificationForUser } from '@/lib/email/notifications';

/**
 * POST /api/auth/verify-email
 * Generates a Firebase email verification link and sends it via the configured
 * transactional email provider.
 */
export async function POST(request: NextRequest) {
  if (!isSameOriginRequest(request)) {
    return NextResponse.json({ error: 'Cross-origin request blocked.' }, { status: 403 });
  }

  const user = await getCurrentFirebaseUser();
  if (!user || !user.email) {
    return NextResponse.json({ error: 'Authentication required.' }, { status: 401 });
  }

  if (user.email_verified) {
    return NextResponse.json({
      success: true,
      alreadyVerified: true,
      message: 'Your email is already verified.',
    });
  }

  const result = await sendEmailVerificationForUser({
    uid: user.uid,
    email: user.email,
    displayName: typeof user.name === 'string' ? user.name : null,
  });

  if (!result.configured) {
    return NextResponse.json(
      { error: result.reason || 'Email service is not configured.' },
      { status: 503 }
    );
  }

  if (!result.sent) {
    return NextResponse.json(
      { error: result.reason || 'Failed to send verification email.' },
      { status: 502 }
    );
  }

  return NextResponse.json({
    success: true,
    message: 'Verification email sent.',
  });
}
