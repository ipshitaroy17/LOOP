import { redirect } from 'next/navigation';
import { connection } from 'next/server';
import { getCurrentFirebaseUser } from '@/lib/firebase/session';
import { getGmailConnectionStatus } from '@/lib/gmail/client';
import InboxClient from './InboxClient';

export const instant = false;

interface InboxPageProps {
  searchParams?: Promise<{ [key: string]: string | string[] | undefined }>;
}

export default async function InboxPage({ searchParams }: InboxPageProps) {
  await connection();
  const user = await getCurrentFirebaseUser();
  if (!user) {
    redirect('/login?redirect=/inbox');
  }

  const resolvedParams = searchParams ? await searchParams : {};
  const errorParam =
    typeof resolvedParams.error === 'string' ? resolvedParams.error : undefined;
  const connectedParam = resolvedParams.connected === '1';

  const status = await getGmailConnectionStatus(user.uid);

  return (
    <InboxClient
      initialStatus={status}
      initialError={errorParam}
      justConnected={connectedParam}
    />
  );
}
