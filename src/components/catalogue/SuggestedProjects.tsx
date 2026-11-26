import Link from 'next/link';
import ProjectCard from './ProjectCard';
import type { Project } from '@/lib/catalogue/types';
import type { OnboardingPreferences } from '@/lib/onboarding/types';
import { rankProjectsForUser } from '@/lib/catalogue/recommendations';

interface SuggestedProjectsProps {
  allProjects: Project[];
  preferences: OnboardingPreferences | null;
  experienceLevel?: string | null;
  savedProjectIds?: string[];
}

export default function SuggestedProjects({
  allProjects,
  preferences,
  experienceLevel,
  savedProjectIds = [],
}: SuggestedProjectsProps) {
  const { isPersonalized, projects } = rankProjectsForUser(
    allProjects,
    preferences,
    experienceLevel,
    3
  );

  return (
    <section aria-labelledby="suggested-heading" className="mb-12">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-6">
        <div className="flex items-center gap-3">
          <h2
            id="suggested-heading"
            className="font-display font-bold text-2xl sm:text-3xl text-ink"
          >
            Suggested for you
          </h2>
          <span className="tag text-xs bg-sage">
            {isPersonalized ? 'Personalised' : 'Recommended'}
          </span>
        </div>

        <Link
          href="/explore"
          className="tag bg-butter text-xs hover:bg-butter/80 transition-colors inline-flex items-center gap-1.5 self-start sm:self-auto"
        >
          <span>Explore all projects</span>
          <span aria-hidden="true">&rarr;</span>
        </Link>
      </div>

      {projects.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 sm:gap-7">
          {projects.map((project, idx) => (
            <ProjectCard
              key={project.id}
              project={project}
              index={idx}
              initialIsSaved={savedProjectIds.includes(project.id)}
            />
          ))}
        </div>
      ) : (
        <div className="c bg-card p-8 sm:p-12 text-center">
          <p className="font-body text-base text-ink/75 mb-4">
            No projects are currently published in the catalogue.
          </p>
          <Link
            href="/explore"
            className="bt bg-sage text-sm"
          >
            Visit Explore page
          </Link>
        </div>
      )}
    </section>
  );
}
