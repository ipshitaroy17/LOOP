import { redirect } from 'next/navigation';
import { connection } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { getUserSavedProjects } from '@/lib/catalogue/saved-projects';
import MyLibraryClient from './MyLibraryClient';

export const instant = false;

export default async function MyProjectsPage() {
  await connection();
  const supabase = await createClient();

  const {
    data: { user },
    error: userError,
  } = await supabase.auth.getUser();

  if (!user || userError) {
    redirect('/login?redirect=/my-projects');
  }

  const { data: profile } = await supabase
    .from('profiles')
    .select('display_name, onboarding_completed')
    .eq('id', user.id)
    .maybeSingle();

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
