import { connection } from 'next/server';
import { getFirestore } from 'firebase-admin/firestore';
import { getOptionalFirebaseAdminApp } from '@/lib/firebase/admin';
import { getCurrentFirebaseUser } from '@/lib/firebase/session';
import { loadAuthenticatedCoachContext } from '@/lib/coach/context';
import { isGeminiConfigured } from '@/lib/coach/gemini';
import type { ChatMessageItem } from '@/components/coach/CoachChatWidget';
import CoachClient from './CoachClient';

export const instant = false;

export default async function CoachPage({
  searchParams,
}: {
  searchParams?: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  await connection();
  const resolvedSearch = searchParams ? await searchParams : {};
  const proposalId =
    typeof resolvedSearch.proposalId === 'string' && resolvedSearch.proposalId.trim()
      ? resolvedSearch.proposalId.trim()
      : null;

  const aiConfigured = isGeminiConfigured();
  const user = await getCurrentFirebaseUser();

  if (!user) {
    return (
      <CoachClient
        authenticated={false}
        aiConfigured={aiConfigured}
        proposalId={null}
        context={null}
        initialMessages={[]}
        initialHasMore={false}
      />
    );
  }

  const adminApp = getOptionalFirebaseAdminApp();
  let messages: ChatMessageItem[] = [];
  let hasMore = false;
  let context = null;

  if (adminApp) {
    const db = getFirestore(adminApp);
    const [convoDoc, fullCtx] = await Promise.all([
      db.collection('coach_conversations').doc(user.uid).get(),
      loadAuthenticatedCoachContext(user.uid, proposalId),
    ]);

    context = fullCtx.summary;
    const raw = convoDoc.data()?.messages;
    if (Array.isArray(raw)) {
      const normalized = raw
        .map((m: Record<string, unknown>, idx: number): ChatMessageItem | null => {
          const role =
            m.role === 'user' || m.sender === 'user'
              ? 'user'
              : m.role === 'assistant' || m.sender === 'coach'
              ? 'assistant'
              : null;
          const text = typeof m.text === 'string' ? m.text : '';
          if (!role || !text) return null;
          return {
            id: typeof m.id === 'string' ? m.id : `m-${idx}`,
            role,
            text,
            created_at:
              typeof m.created_at === 'string' ? m.created_at : undefined,
          };
        })
        .filter((m): m is ChatMessageItem => m !== null);

      hasMore = normalized.length > 30;
      messages = normalized.slice(-30);
    }
  }

  return (
    <CoachClient
      authenticated={true}
      aiConfigured={aiConfigured}
      proposalId={proposalId}
      context={context}
      initialMessages={messages}
      initialHasMore={hasMore}
    />
  );
}
