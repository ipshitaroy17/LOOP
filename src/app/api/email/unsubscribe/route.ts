import { NextResponse, type NextRequest } from 'next/server';
import { getFirestore } from 'firebase-admin/firestore';
import { getOptionalFirebaseAdminApp } from '@/lib/firebase/admin';
import { verifyUnsubscribeToken } from '@/lib/email/mailer';

export async function GET(request: NextRequest) {
  const token = request.nextUrl.searchParams.get('token') || '';
  const uid = verifyUnsubscribeToken(token);

  if (!uid) {
    return new NextResponse(
      '<html><body style="font-family:sans-serif;padding:32px;background:#FFF4DE;color:#2A2528;"><h2>Invalid or expired unsubscribe link</h2><p>You can manage email preferences anytime in Knots Settings.</p></body></html>',
      { status: 400, headers: { 'Content-Type': 'text/html; charset=utf-8' } }
    );
  }

  const adminApp = getOptionalFirebaseAdminApp();
  if (adminApp) {
    const db = getFirestore(adminApp);
    await db
      .collection('users')
      .doc(uid)
      .set(
        {
          email_unsubscribed: true,
          settings: { reminders: false },
          updated_at: new Date().toISOString(),
        },
        { merge: true }
      );
  }

  return new NextResponse(
    '<html><body style="font-family:sans-serif;padding:32px;background:#FFF4DE;color:#2A2528;"><h2>Unsubscribed</h2><p>You will no longer receive optional practice or activity emails from Knots. Account security emails remain active.</p></body></html>',
    { status: 200, headers: { 'Content-Type': 'text/html; charset=utf-8' } }
  );
}
