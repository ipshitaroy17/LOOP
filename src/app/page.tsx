import { Suspense } from 'react';
import Link from 'next/link';
import { connection } from 'next/server';
import AuthNav from '@/components/AuthNav';
import Logo from '@/components/Logo';
import LandingClient from '@/components/landing/LandingClient';
import { getPublishedProjects } from '@/lib/catalogue/queries';
import type { Project } from '@/lib/catalogue/types';

export const instant = false;

function AuthNavFallback() {
  return (
    <div className="flex items-center gap-3">
      <Link
        href="/login"
        className="bt bg-card px-4 py-2 text-sm min-h-[40px] rounded-[12px]"
      >
        Log in
      </Link>
      <Link
        href="/signup"
        className="bt bg-pink px-4 py-2 text-sm min-h-[40px] rounded-[12px]"
      >
        Sign up
      </Link>
    </div>
  );
}

export default async function Home() {
  await connection();

  let projects: Project[] = [];
  try {
    const res = await getPublishedProjects({}, 12);
    projects = res.projects || [];
  } catch {
    projects = [];
  }

  const navBar = (
    <nav
      aria-label="Primary Navigation"
      className="c sticky top-3 z-20 mt-4 bg-card px-5 py-3 flex items-center justify-between gap-4"
    >
      <Link href="/" aria-label="LOOP Home" className="inline-flex items-center">
        <Logo size="md" />
      </Link>

      <div className="flex items-center gap-5">
        <a
          href="#modes"
          className="hidden md:inline font-bold text-ink hover:underline"
        >
          Modes
        </a>
        <a
          href="#make"
          className="hidden md:inline font-bold text-ink hover:underline"
        >
          Make this
        </a>
        <a
          href="#how"
          className="hidden md:inline font-bold text-ink hover:underline"
        >
          How
        </a>
        <Link
          href="/explore"
          className="hidden sm:inline font-bold text-ink hover:underline"
        >
          Explore
        </Link>

        <Suspense fallback={<AuthNavFallback />}>
          <AuthNav />
        </Suspense>
      </div>
    </nav>
  );

  return <LandingClient projects={projects} navSlot={navBar} />;
}
