import React from 'react';

export interface LogoProps {
  size?: 'sm' | 'md' | 'lg' | 'xl';
  className?: string;
  'aria-label'?: string;
}

const sizeMap: Record<NonNullable<LogoProps['size']>, { text: string; svg: number }> = {
  sm: { text: 'text-xl', svg: 26 },
  md: { text: 'text-2xl sm:text-3xl', svg: 34 },
  lg: { text: 'text-3xl sm:text-4xl', svg: 42 },
  xl: { text: 'text-5xl sm:text-6xl', svg: 56 },
};

export default function Logo({
  size = 'md',
  className = '',
  'aria-label': ariaLabel = 'LOOP',
}: LogoProps) {
  const { text, svg } = sizeMap[size];

  return (
    <span
      className={`inline-flex items-center gap-2 font-display font-bold text-ink select-none tracking-tight ${text} ${className}`}
      aria-label={ariaLabel}
      role="img"
    >
      <svg
        width={svg}
        height={svg}
        viewBox="0 0 38 38"
        aria-hidden="true"
        className="shrink-0"
      >
        <circle
          cx="19"
          cy="19"
          r="15"
          fill="#D9CCF2"
          stroke="#2A2528"
          strokeWidth="3"
        />
        <path
          d="M8 15c8-6 14 6 22-1M8 23c8-6 14 6 22-1"
          fill="none"
          stroke="#2A2528"
          strokeWidth="2.5"
        />
      </svg>
      <span>LOOP</span>
    </span>
  );
}
