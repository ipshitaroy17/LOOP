'use client';

import { useRouter, useSearchParams } from 'next/navigation';
import { useState, useTransition } from 'react';
import { CATALOGUE_CATEGORIES, CATALOGUE_DIFFICULTIES } from '@/lib/catalogue/categories';

interface ExploreFiltersProps {
  totalCount: number;
}

const CATEGORY_COLORS = ['bg-card', 'bg-pink', 'bg-butter', 'bg-lilac', 'bg-sage', 'bg-butter', 'bg-pink'];

export default function ExploreFilters({ totalCount }: ExploreFiltersProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [isPending, startTransition] = useTransition();

  const currentSearch = searchParams.get('q') || '';
  const currentCategory = searchParams.get('category') || 'all';
  const currentDifficulty = searchParams.get('difficulty') || 'all';

  const [prevSearch, setPrevSearch] = useState(currentSearch);
  const [searchInput, setSearchInput] = useState(currentSearch);

  if (prevSearch !== currentSearch) {
    setPrevSearch(currentSearch);
    setSearchInput(currentSearch);
  }

  const updateFilters = (newParams: { q?: string; category?: string; difficulty?: string }) => {
    const params = new URLSearchParams(searchParams.toString());
    params.delete('page');

    if (newParams.q !== undefined) {
      if (newParams.q.trim()) {
        params.set('q', newParams.q.trim());
      } else {
        params.delete('q');
      }
    }

    if (newParams.category !== undefined) {
      if (newParams.category && newParams.category !== 'all') {
        params.set('category', newParams.category);
      } else {
        params.delete('category');
      }
    }

    if (newParams.difficulty !== undefined) {
      if (newParams.difficulty && newParams.difficulty !== 'all') {
        params.set('difficulty', newParams.difficulty);
      } else {
        params.delete('difficulty');
      }
    }

    const queryString = params.toString();
    startTransition(() => {
      router.push(queryString ? `/explore?${queryString}` : '/explore');
    });
  };

  const handleSearchSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const value = new FormData(e.currentTarget).get('q');
    updateFilters({ q: typeof value === 'string' ? value : '' });
  };

  return (
    <div className="w-full flex flex-col gap-4 mb-8">
      {/* Search Input */}
      <form action="/explore" method="get" onSubmit={handleSearchSubmit} className="w-full">
        {currentCategory !== 'all' && <input type="hidden" name="category" value={currentCategory} />}
        {currentDifficulty !== 'all' && <input type="hidden" name="difficulty" value={currentDifficulty} />}
        <label htmlFor="se" className="sr-only">
          Search crochet projects and videos
        </label>
        <div className="relative">
          <input
            id="se"
            type="search"
            name="q"
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            placeholder="Try lily, granny square, or a crochet bag…"
            maxLength={80}
            className="in pr-24"
            aria-label="Search crochet projects and videos"
          />
          <button
            type="submit"
            className="bt bg-sage absolute right-1.5 top-1.5 bottom-1.5 px-4 text-sm min-h-[36px] rounded-[10px]"
          >
            Search
          </button>
        </div>
      </form>

      {/* Category Filter Pills */}
      <div className="flex gap-2.5 flex-wrap items-center">
        <span className="font-display font-bold text-xs uppercase tracking-wider text-ink/70 mr-1">
          Category:
        </span>
        <button
          type="button"
          onClick={() => updateFilters({ category: 'all' })}
          className={`tb ${currentCategory === 'all' ? 'on bg-butter' : 'bg-card'}`}
        >
          All
        </button>
        {CATALOGUE_CATEGORIES.filter((c) => c.id !== 'all').map((cat, idx) => {
          const isSelected = currentCategory === cat.id;
          const bgCol = CATEGORY_COLORS[(idx + 1) % CATEGORY_COLORS.length];
          return (
            <button
              key={cat.id}
              type="button"
              onClick={() => updateFilters({ category: cat.id })}
              className={`tb ${isSelected ? 'on' : ''} ${bgCol}`}
            >
              {cat.label}
            </button>
          );
        })}
      </div>

      {/* Difficulty Filter Pills */}
      <div className="flex gap-2.5 flex-wrap items-center">
        <span className="font-display font-bold text-xs uppercase tracking-wider text-ink/70 mr-1">
          Difficulty:
        </span>
        <button
          type="button"
          onClick={() => updateFilters({ difficulty: 'all' })}
          className={`tb ${currentDifficulty === 'all' ? 'on bg-butter' : 'bg-card'}`}
        >
          All
        </button>
        {CATALOGUE_DIFFICULTIES.filter((d) => d.id !== 'all').map((diff) => {
          const isSelected = currentDifficulty === diff.id;
          return (
            <button
              key={diff.id}
              type="button"
              onClick={() => updateFilters({ difficulty: diff.id })}
              className={`tb ${isSelected ? 'on bg-butter' : 'bg-card'}`}
            >
              {diff.label}
            </button>
          );
        })}
      </div>

      {/* Count & Reset */}
      <div className="flex items-center justify-between pt-2">
        <p className="sg font-display font-bold text-lg text-ink">
          {totalCount} KNOTS {totalCount === 1 ? 'project' : 'projects'}
          {isPending && <span className="text-sm font-normal text-ink/60 ml-2">Updating...</span>}
        </p>

        {(currentSearch || currentCategory !== 'all' || currentDifficulty !== 'all') && (
          <button
            type="button"
            onClick={() => {
              setSearchInput('');
              updateFilters({ q: '', category: 'all', difficulty: 'all' });
            }}
            className="tag bg-pink text-xs hover:bg-pink/80 cursor-pointer"
          >
            Clear all filters ✕
          </button>
        )}
      </div>
    </div>
  );
}
