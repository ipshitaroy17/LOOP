import { NextResponse, type NextRequest } from 'next/server';
import { getCurrentFirebaseUser } from '@/lib/firebase/session';
import { listGmailMessages } from '@/lib/gmail/client';

export async function GET(request: NextRequest) {
  const user = await getCurrentFirebaseUser();
  if (!user) {
    return NextResponse.json({ error: 'Authentication required.' }, { status: 401 });
  }

  const query = request.nextUrl.searchParams.get('q') || '';
  const result = await listGmailMessages(user.uid, query);

  if (result.error) {
    return NextResponse.json(
      {
        error: result.error,
        reconnectRequired: Boolean(result.reconnectRequired),
      },
      { status: result.reconnectRequired ? 401 : 400 }
    );
  }

  return NextResponse.json({ messages: result.messages ?? [] });
}
