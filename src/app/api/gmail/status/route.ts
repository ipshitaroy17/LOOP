import { NextResponse } from 'next/server';
import { getCurrentFirebaseUser } from '@/lib/firebase/session';
import { getGmailConnectionStatus } from '@/lib/gmail/client';

export async function GET() {
  const user = await getCurrentFirebaseUser();
  if (!user) {
    return NextResponse.json({ error: 'Authentication required.' }, { status: 401 });
  }

  const status = await getGmailConnectionStatus(user.uid);
  return NextResponse.json(status);
}
