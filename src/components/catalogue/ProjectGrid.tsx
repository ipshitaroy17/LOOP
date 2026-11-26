'use client';

import Link from 'next/link';
import ProjectCard from './ProjectCard';
import type { Project } from '@/lib/catalogue/types';

interface ProjectGridProps {
  projects: Project[];
  error?: string | null;
  hasActiveFilters?: boolean;
  savedProjectIds?: string[];
  searchQueryString?: string;
}

export default function ProjectGrid({
  projects,
  error,
  hasActiveFilters = false,
  savedProjectIds = [],
  searchQueryString,
}: ProjectGridProps) {
  // 1. Error state
  if (error) {
    return (
      <div
        role="alert"
        className="c bg-card p-8 sm:p-12 text-center"
      >
        <span className="tag bg-pink mb-3">Error</span>
        <h3 className="font-display text-2xl font-bold text-ink mb-2">
          Unable to Load Catalogue
        </h3>
        <p className="font-body text-base text-ink/75 max-w-md mx-auto mb-6">
          {error}
        </p>
        <button
          type="button"
          onClick={() => window.location.reload()}
          className="bt bg-sage text-sm"
        >
          Try again
        </button>
      </div>
    );
  }

  // 2. Empty states
  if (projects.length === 0) {
    if (hasActiveFilters) {
      return (
        <div className="c bg-card p-8 sm:p-12 text-center">
          <span className="tag bg-butter mb-3">No matches</span>
          <h3 className="font-display text-2xl font-bold text-ink mb-2">
            No matching projects found
          </h3>
          <p className="font-body text-base text-ink/75 max-w-md mx-auto mb-6">
            We couldn&apos;t find any crochet projects matching your current search or filter combination.
          </p>
          <Link
            href="/explore"
            className="bt bg-card text-sm"
          >
            Clear all filters
          </Link>
        </div>
      );
    }

    return (
      <div className="c bg-card p-8 sm:p-12 text-center">
        <span className="tag bg-lilac mb-3">Empty catalogue</span>
        <h3 className="font-display text-2xl font-bold text-ink mb-2">
          No projects published yet
        </h3>
        <p className="font-body text-base text-ink/75 max-w-md mx-auto mb-6">
          We are preparing new crochet tutorials for you. Please check back soon!
        </p>
      </div>
    );
  }

  return (
    <div
      className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 sm:gap-7"
      aria-label="Catalogue project cards"
    >
      {projects.map((project, idx) => (
        <ProjectCard
          key={project.id}
          project={project}
          index={idx}
          priority={idx < 6}
          initialIsSaved={savedProjectIds.includes(project.id)}
          searchQueryString={searchQueryString}
        />
      ))}
    </div>
  );
}
