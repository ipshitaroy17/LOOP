import { redirect } from 'next/navigation';
import { connection } from 'next/server';
import {
  getCurrentFirebaseUser,
  getOrCreateFirebaseUserProfile,
} from '@/lib/firebase/session';
import { getUserSavedProjects } from '@/lib/catalogue/saved-projects';
import MyLibraryClient from './MyLibraryClient';

export const instant = false;

export default async function MyProjectsPage() {
  await connection();
  const user = await getCurrentFirebaseUser();

  if (!user) {
    redirect('/login?redirect=/my-projects');
  }

  const profile = await getOrCreateFirebaseUserProfile(user.uid, {
    displayName: typeof user.name === 'string' ? user.name : null,
    email: user.email ?? null,
  });

  if (profile && !profile.onboarding_completed) {
    redirect('/onboarding');
  }

  const { savedProjects } = await getUserSavedProjects();

  return (
    <div className="w-full pb-12">
      <MyLibraryClient initialSavedProjects={savedProjects} />
    </div>
  );
}
