import { NextResponse, type NextRequest } from 'next/server';
import { getCurrentFirebaseUser } from '@/lib/firebase/session';
import { getGmailMessageDetail } from '@/lib/gmail/client';

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const user = await getCurrentFirebaseUser();
  if (!user) {
    return NextResponse.json({ error: 'Authentication required.' }, { status: 401 });
  }

  const { id } = await context.params;
  if (!id) {
    return NextResponse.json({ error: 'Message ID is required.' }, { status: 400 });
  }

  const result = await getGmailMessageDetail(user.uid, id);
  if (result.error || !result.message) {
    return NextResponse.json(
      {
        error: result.error || 'Message not found.',
        reconnectRequired: Boolean(result.reconnectRequired),
      },
      { status: result.reconnectRequired ? 401 : 400 }
    );
  }

  return NextResponse.json({ message: result.message });
}
