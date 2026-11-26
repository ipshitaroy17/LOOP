import { createClient } from '@/lib/supabase/server';
import { redirect } from 'next/navigation';
import { connection } from 'next/server';
import Link from 'next/link';
import type { OnboardingPreferences, MultipleAnswer, SingleAnswer } from '@/lib/onboarding/types';
import SuggestedProjects from '@/components/catalogue/SuggestedProjects';
import { getPublishedProjects } from '@/lib/catalogue/queries';
import { getUserSavedProjectIds } from '@/lib/catalogue/saved-projects';

export const instant = false;

export default async function DashboardPage() {
  await connection();
  const supabase = await createClient();

  const {
    data: { user },
    error: userError,
  } = await supabase.auth.getUser();

  if (!user || userError) {
    redirect('/login?redirect=/dashboard');
  }

  const { data: profile } = await supabase
    .from('profiles')
    .select('*')
    .eq('id', user.id)
    .maybeSingle();

  if (profile && !profile.onboarding_completed) {
    redirect('/onboarding');
  }

  const displayName =
    profile?.display_name ||
    user.user_metadata?.display_name ||
    user.user_metadata?.full_name ||
    user.email?.split('@')[0] ||
    'Crochet Learner';

  const memberSince = user.created_at
    ? new Date(user.created_at).toLocaleDateString('en-US', {
        month: 'long',
        year: 'numeric',
      })
    : null;

  const preferences = (profile?.onboarding_preferences as unknown as OnboardingPreferences) || null;
  const answers = preferences?.answers || {};

  const [catalogueResult, savedProjectIdsSet] = await Promise.all([
    getPublishedProjects({}, 20),
    getUserSavedProjectIds(),
  ]);
  const savedProjectIds = Array.from(savedProjectIdsSet);

  // 1. Experience Level
  let experienceLabel = 'Not specified';
  if (profile?.experience_level === 'beginner') experienceLabel = 'Complete beginner';
  else if (profile?.experience_level === 'intermediate') experienceLabel = 'Intermediate';
  else if (profile?.experience_level === 'advanced') experienceLabel = 'Experienced';
  else if (answers.experience_level && !('skipped' in answers.experience_level)) {
    experienceLabel = (answers.experience_level as SingleAnswer).label;
  }

  // 2. Interests
  let interestsLabel = 'Not specified';
  if (answers.interests) {
    if ('skipped' in answers.interests) {
      interestsLabel = 'Skipped for now';
    } else {
      const multi = answers.interests as MultipleAnswer;
      interestsLabel = multi.labels && multi.labels.length > 0 ? multi.labels.join(', ') : 'None selected';
    }
  }

  // 3. Preferred Learning Mode
  let learningModeLabel = 'Not specified';
  if (answers.learning_style) {
    if ('skipped' in answers.learning_style) {
      learningModeLabel = 'Skipped for now';
    } else {
      const single = answers.learning_style as SingleAnswer;
      learningModeLabel = single.label || 'Not specified';
    }
  }

  return (
    <div className="w-full flex flex-col gap-8 pb-12">
      {/* ── Welcome & Search Section ── */}
      <section className="flex flex-col gap-4">
        <span className="tag bg-butter text-xs self-start">Welcome back</span>
        <h1 className="font-display font-bold text-3xl sm:text-5xl text-ink leading-tight">
          Welcome, {displayName}!
        </h1>
        <form action="/explore" method="GET" className="relative w-full">
          <input
            name="q"
            className="in"
            type="search"
            placeholder="Search flowers, bunnies, bags..."
            aria-label="Search projects"
          />
        </form>
        <div className="flex gap-2.5 flex-wrap">
          {[
            ['Flowers', 'bg-pink', 'garment'],
            ['Keychains', 'bg-butter', 'accessory'],
            ['Bags', 'bg-lilac', 'accessory'],
            ['Amigurumi', 'bg-sage', 'amigurumi'],
            ['Home decor', 'bg-butter', 'home'],
          ].map(([label, bg, cat]) => (
            <Link
              key={label}
              href={`/explore?category=${cat}`}
              className={`tb text-xs ${bg}`}
            >
              {label}
            </Link>
          ))}
        </div>
      </section>

      {/* ── Continue where you left off Card ── */}
      <section className="c bg-lilac p-6 sm:p-7 grid grid-cols-1 md:grid-cols-[180px_1fr] gap-6 items-center">
        <div className="c h-[130px] bg-card overflow-hidden flex items-center justify-center relative">
          <svg viewBox="0 0 120 120" width="100" height="100" aria-hidden="true">
            <g stroke="#2A2528" strokeWidth="3" fill="#FFFDF6">
              {[0, 45, 90, 135, 180, 225, 270, 315].map((a) => (
                <ellipse key={a} cx="60" cy="26" rx="12" ry="20" transform={`rotate(${a} 60 60)`} />
              ))}
              <circle cx="60" cy="60" r="13" fill="#FBE9A0" />
            </g>
          </svg>
        </div>
        <div className="flex flex-col gap-2.5">
          <span className="tag bg-card text-xs self-start">
            Continue where you left off
          </span>
          <h2 className="font-display font-bold text-2xl sm:text-3xl text-ink">
            Beginner practice square
          </h2>
          <p className="text-sm font-medium text-ink/80">
            Step 1 of 5 · Video, Written & Guided modes
          </p>
          <div className="pl w-full max-w-md">
            <b style={{ width: '40%' }} />
          </div>
          <div className="pt-2">
            <Link
              href="/projects/beginner-practice-square"
              className="bt bg-sage text-sm inline-flex self-start"
            >
              Resume project →
            </Link>
          </div>
        </div>
      </section>

      {/* ── Suggested for you ── */}
      <SuggestedProjects
        allProjects={catalogueResult.projects}
        preferences={preferences}
        experienceLevel={profile?.experience_level}
        savedProjectIds={savedProjectIds}
      />

      {/* ── Your Learning Preferences Card ── */}
      <section className="c bg-card p-6 sm:p-8 flex flex-col gap-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <h2 className="font-display font-bold text-2xl text-ink">
            Your learning preferences
          </h2>
          <Link
            href="/onboarding?edit=true"
            className="tb text-xs self-start sm:self-auto bg-card"
          >
            Edit preferences
          </Link>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="c bg-sage p-4 flex flex-col gap-1">
            <p className="font-display font-bold text-xs uppercase text-ink/70">
              Skill level
            </p>
            <p className="font-display font-bold text-lg text-ink">
              {experienceLabel}
            </p>
          </div>

          <div className="c bg-butter p-4 flex flex-col gap-1">
            <p className="font-display font-bold text-xs uppercase text-ink/70">
              Learning style
            </p>
            <p className="font-display font-bold text-lg text-ink">
              {learningModeLabel}
            </p>
          </div>

          <div className="c bg-lilac p-4 flex flex-col gap-1">
            <p className="font-display font-bold text-xs uppercase text-ink/70">
              Interested in
            </p>
            <p className="font-display font-bold text-base text-ink line-clamp-2">
              {interestsLabel}
            </p>
          </div>
        </div>
      </section>

      {/* ── Account Details Card ── */}
      <section className="c bg-card p-6 sm:p-8 flex flex-col gap-6">
        <h2 className="font-display font-bold text-2xl text-ink">
          Account details
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="c bg-card p-4 flex flex-col gap-1">
            <p className="font-display font-bold text-xs uppercase text-ink/70">
              Display name
            </p>
            <p className="font-display font-bold text-lg text-ink">
              {displayName}
            </p>
          </div>

          <div className="c bg-card p-4 flex flex-col gap-1">
            <p className="font-display font-bold text-xs uppercase text-ink/70">
              Member since
            </p>
            <p className="font-display font-bold text-lg text-ink">
              {memberSince || 'Recently joined'}
            </p>
          </div>

          <div className="c bg-sage p-4 flex flex-col gap-1">
            <p className="font-display font-bold text-xs uppercase text-ink/70">
              Account status
            </p>
            <p className="font-display font-bold text-lg text-ink">
              Active Member
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}
