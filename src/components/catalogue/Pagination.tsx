'use client';

import { useRouter, useSearchParams } from 'next/navigation';
import { useTransition } from 'react';

interface PaginationProps {
  currentPage: number;
  totalPages: number;
  totalCount: number;
  pageSize: number;
}

export default function Pagination({
  currentPage,
  totalPages,
  totalCount,
  pageSize,
}: PaginationProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [isPending, startTransition] = useTransition();

  if (totalPages <= 1) {
    return null;
  }

  const navigateToPage = (newPage: number) => {
    if (newPage < 1 || newPage > totalPages || newPage === currentPage) return;

    const params = new URLSearchParams(searchParams.toString());
    params.set('page', newPage.toString());

    startTransition(() => {
      router.push(`/explore?${params.toString()}`);
    });
  };

  const startIdx = (currentPage - 1) * pageSize + 1;
  const endIdx = Math.min(currentPage * pageSize, totalCount);

  return (
    <nav
      aria-label="Catalogue pagination"
      className="w-full mt-10 pt-6 border-t-3 border-ink flex flex-col sm:flex-row items-center justify-between gap-4 font-body"
    >
      <p className="text-sm font-medium text-ink">
        Showing <span className="font-bold text-ink">{startIdx}</span> to{' '}
        <span className="font-bold text-ink">{endIdx}</span> of{' '}
        <span className="font-bold text-ink">{totalCount}</span> projects
      </p>

      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={() => navigateToPage(currentPage - 1)}
          disabled={currentPage <= 1 || isPending}
          className="tb text-xs disabled:opacity-40 disabled:cursor-not-allowed"
          aria-label="Previous page"
        >
          &larr; Previous
        </button>

        <span className="tag bg-butter text-xs px-3 py-1">
          Page {currentPage} of {totalPages}
        </span>

        <button
          type="button"
          onClick={() => navigateToPage(currentPage + 1)}
          disabled={currentPage >= totalPages || isPending}
          className="tb text-xs disabled:opacity-40 disabled:cursor-not-allowed"
          aria-label="Next page"
        >
          Next &rarr;
        </button>
      </div>
    </nav>
  );
}
