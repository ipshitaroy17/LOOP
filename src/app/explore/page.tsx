import { connection } from 'next/server';
import ExploreFilters from '@/components/catalogue/ExploreFilters';
import ProjectGrid from '@/components/catalogue/ProjectGrid';
import VideoDiscovery from '@/components/tutorial/VideoDiscovery';
import Pagination from '@/components/catalogue/Pagination';
import { getPublishedProjects } from '@/lib/catalogue/queries';
import { sanitizeCategoryFilter, sanitizeDifficultyFilter } from '@/lib/catalogue/categories';
import { getUserSavedProjectIds } from '@/lib/catalogue/saved-projects';

export const instant = false;

interface ExplorePageProps {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}

export default async function ExplorePage({ searchParams }: ExplorePageProps) {
  await connection();
  const resolvedParams = await searchParams;

  const rawSearch = typeof resolvedParams.q === 'string' ? resolvedParams.q : undefined;
  const rawCategory = typeof resolvedParams.category === 'string' ? resolvedParams.category : undefined;
  const rawDifficulty = typeof resolvedParams.difficulty === 'string' ? resolvedParams.difficulty : undefined;
  const rawPage = typeof resolvedParams.page === 'string' ? parseInt(resolvedParams.page, 10) : 1;
  const page = isNaN(rawPage) || rawPage < 1 ? 1 : rawPage;

  const category = sanitizeCategoryFilter(rawCategory);
  const difficulty = sanitizeDifficultyFilter(rawDifficulty);

  const hasActiveFilters = Boolean(
    (rawSearch && rawSearch.trim().length > 0) ||
    category ||
    difficulty
  );

  const currentParams = new URLSearchParams();
  if (rawSearch && rawSearch.trim()) currentParams.set('q', rawSearch.trim());
  if (category) currentParams.set('category', category);
  if (difficulty) currentParams.set('difficulty', difficulty);
  if (page > 1) currentParams.set('page', page.toString());
  const searchQueryString = currentParams.toString();

  const [queryResult, savedProjectIdsSet] = await Promise.all([
    getPublishedProjects({
      search: rawSearch,
      category,
      difficulty,
      page,
      pageSize: 12,
    }),
    getUserSavedProjectIds(),
  ]);

  const savedProjectIds = Array.from(savedProjectIdsSet);

  return (
    <div className="w-full">
      {/* ── Page Header ── */}
      <div className="mb-6">
        <span className="tag bg-butter text-xs mb-2">Search and filter</span>
        <h1 className="dsp text-3xl sm:text-5xl text-ink leading-tight mt-1">
          Discover projects
        </h1>
      </div>

      {/* ── Filter Controls ── */}
      <ExploreFilters totalCount={queryResult.totalCount} />

      <VideoDiscovery key={rawSearch?.trim() ?? ''} query={rawSearch ?? ''} />

      {/* ── Project Grid ── */}
      <h2 className="dsp mb-4 text-2xl text-ink">KNOTS projects</h2>
      <ProjectGrid
        projects={queryResult.projects}
        hasActiveFilters={hasActiveFilters}
        savedProjectIds={savedProjectIds}
        searchQueryString={searchQueryString}
      />

      {/* ── Pagination ── */}
      <Pagination
        currentPage={page}
        totalPages={queryResult.totalPages}
        totalCount={queryResult.totalCount}
        pageSize={12}
      />
    </div>
  );
}
