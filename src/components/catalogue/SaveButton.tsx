'use client';

import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { toggleSaveProjectAction } from '@/app/projects/actions';

interface SaveButtonProps {
  projectId: string;
  initialIsSaved?: boolean;
  variant?: 'card' | 'detail';
  projectTitle?: string;
  onToggle?: (isSaved: boolean) => void;
}

export default function SaveButton({
  projectId,
  initialIsSaved = false,
  variant = 'card',
  projectTitle,
  onToggle,
}: SaveButtonProps) {
  const router = useRouter();
  const [isSaved, setIsSaved] = useState(initialIsSaved);
  const [isPending, startTransition] = useTransition();
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Sync state if initialIsSaved prop changes
  const [prevInitial, setPrevInitial] = useState(initialIsSaved);
  if (prevInitial !== initialIsSaved) {
    setPrevInitial(initialIsSaved);
    setIsSaved(initialIsSaved);
  }

  const handleToggle = async (e: React.MouseEvent<HTMLButtonElement>) => {
    e.preventDefault();
    e.stopPropagation();

    if (isPending) return;
    setErrorMessage(null);

    const nextSavedState = !isSaved;
    setIsSaved(nextSavedState);

    startTransition(async () => {
      const result = await toggleSaveProjectAction(projectId, isSaved);

      if (result.requiresAuth) {
        setIsSaved(isSaved);
        const currentPath = window.location.pathname + window.location.search;
        router.push(`/login?redirect=${encodeURIComponent(currentPath)}`);
        return;
      }

      if (!result.success) {
        setIsSaved(isSaved);
        setErrorMessage(result.error || 'Failed to update saved status.');
      } else {
        const confirmedSaved = result.isSaved ?? nextSavedState;
        setIsSaved(confirmedSaved);
        if (onToggle) {
          onToggle(confirmedSaved);
        }
      }
    });
  };

  const bookmarkIcon = (
    <svg
      className="w-3.5 h-3.5 shrink-0"
      viewBox="0 0 24 24"
      fill={isSaved ? 'currentColor' : 'none'}
      stroke="currentColor"
      strokeWidth={isSaved ? '2' : '2.5'}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z" />
    </svg>
  );

  const accessibleLabel = isSaved
    ? `Remove ${projectTitle || 'project'} from saved projects`
    : `Save ${projectTitle || 'project'} to My Projects`;

  if (variant === 'detail') {
    return (
      <div className="flex flex-col items-start gap-1">
        <button
          type="button"
          onClick={handleToggle}
          disabled={isPending}
          aria-label={accessibleLabel}
          aria-pressed={isSaved}
          className={`bt py-2 px-5 min-h-[44px] text-sm gap-2 cursor-pointer ${
            isSaved ? 'bg-butter' : 'bg-card'
          }`}
        >
          {bookmarkIcon}
          <span>{isSaved ? 'Saved in library' : 'Save to library'}</span>
        </button>
        {errorMessage && (
          <span className="tag text-xs bg-pink mt-1" role="alert">
            {errorMessage}
          </span>
        )}
      </div>
    );
  }

  return (
    <div className="relative">
      <button
        type="button"
        onClick={handleToggle}
        disabled={isPending}
        aria-label={accessibleLabel}
        aria-pressed={isSaved}
        className={`tag text-xs flex items-center gap-1.5 cursor-pointer transition-transform hover:scale-105 active:scale-95 ${
          isSaved ? 'bg-butter' : 'bg-card'
        }`}
      >
        {bookmarkIcon}
        <span>{isSaved ? 'Saved' : 'Save'}</span>
      </button>

      {errorMessage && (
        <span
          className="tag text-xs bg-pink absolute top-full left-0 mt-1 z-30 whitespace-nowrap"
          role="alert"
        >
          {errorMessage}
        </span>
      )}
    </div>
  );
}
