import { redirect } from 'next/navigation';
import { connection } from 'next/server';
import { getUserProfileDataAction } from './actions';
import ProfileClient from './ProfileClient';

export const instant = false;

export default async function ProfilePage() {
  await connection();
  const profile = await getUserProfileDataAction();

  if (!profile.authenticated) {
    redirect('/login?redirect=/profile');
  }

  return <ProfileClient initialProfile={profile} />;
}
