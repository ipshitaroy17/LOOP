import { redirect } from 'next/navigation';
import { connection } from 'next/server';
import { getStashDataAction } from './actions';
import StashClient from './StashClient';

export const instant = false;

export default async function StashPage() {
  await connection();
  const data = await getStashDataAction();

  if (!data.authenticated) {
    redirect('/login?redirect=/stash');
  }

  return (
    <StashClient
      initialYarns={data.yarns}
      initialHooks={data.hooks}
      initialError={data.error}
    />
  );
}
