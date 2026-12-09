import { NextResponse, type NextRequest } from 'next/server';
import { isSameOriginRequest } from '@/lib/firebase/csrf';
import { getCurrentFirebaseUser } from '@/lib/firebase/session';
import { sendGmailMessage } from '@/lib/gmail/client';

export async function POST(request: NextRequest) {
  if (!isSameOriginRequest(request)) {
    return NextResponse.json({ error: 'Cross-origin request blocked.' }, { status: 403 });
  }

  const user = await getCurrentFirebaseUser();
  if (!user) {
    return NextResponse.json({ error: 'Authentication required.' }, { status: 401 });
  }

  let body: {
    to?: unknown;
    subject?: unknown;
    body?: unknown;
    threadId?: unknown;
    inReplyTo?: unknown;
    references?: unknown;
  };
  try {
    body = (await request.json()) as typeof body;
  } catch {
    return NextResponse.json({ error: 'Invalid JSON payload.' }, { status: 400 });
  }

  const result = await sendGmailMessage(user.uid, {
    to: typeof body.to === 'string' ? body.to : '',
    subject: typeof body.subject === 'string' ? body.subject : '',
    body: typeof body.body === 'string' ? body.body : '',
    threadId: typeof body.threadId === 'string' ? body.threadId : undefined,
    inReplyTo: typeof body.inReplyTo === 'string' ? body.inReplyTo : undefined,
    references: typeof body.references === 'string' ? body.references : undefined,
  });

  if (!result.success) {
    return NextResponse.json(
      {
        error: result.error || 'Failed to send email.',
        reconnectRequired: Boolean(result.reconnectRequired),
      },
      { status: result.reconnectRequired ? 401 : 400 }
    );
  }

  return NextResponse.json({ success: true, id: result.id });
}
