'use client';

import Link from 'next/link';
import { useSearchParams } from 'next/navigation';

export interface TutorialViewSwitcherProps {
  activeView: 'video' | 'written' | 'guided';
  videoHref: string;
  writtenHref: string;
  guidedHref: string;
  hasVideo?: boolean;
  hasSteps?: boolean;
  stepsCount?: number;
  className?: string;
}

export default function TutorialViewSwitcher({
  activeView,
  videoHref,
  writtenHref,
  guidedHref,
  className = '',
}: TutorialViewSwitcherProps) {
  const searchParams = useSearchParams();
  const step = searchParams?.get('step');

  const isVideo = activeView === 'video';
  const isWritten = activeView === 'written';
  const isGuided = activeView === 'guided';

  const appendStep = (href: string) =>
    step && !href.includes('step=')
      ? `${href}${href.includes('?') ? '&' : '?'}step=${step}`
      : href;

  return (
    <div
      role="tablist"
      aria-label="Tutorial learning modes"
      className={`flex flex-wrap items-center gap-2.5 ${className}`}
    >
      <Link
        href={appendStep(videoHref)}
        role="tab"
        id="tab-video"
        aria-controls="panel-video"
        aria-selected={isVideo}
        tabIndex={isVideo ? 0 : -1}
        scroll={false}
        className={`tb ${isVideo ? 'on bg-butter' : 'bg-card'}`}
      >
        Video
      </Link>

      <Link
        href={appendStep(guidedHref)}
        role="tab"
        id="tab-guided"
        aria-controls="panel-guided"
        aria-selected={isGuided}
        tabIndex={isGuided ? 0 : -1}
        scroll={false}
        className={`tb ${isGuided ? 'on bg-butter' : 'bg-card'}`}
      >
        Step by step
      </Link>

      <Link
        href={appendStep(writtenHref)}
        role="tab"
        id="tab-written"
        aria-controls="panel-written"
        aria-selected={isWritten}
        tabIndex={isWritten ? 0 : -1}
        scroll={false}
        className={`tb ${isWritten ? 'on bg-butter' : 'bg-card'}`}
      >
        Written pattern
      </Link>
    </div>
  );
}
