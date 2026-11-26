import React from 'react';
import Link from 'next/link';

export interface PillButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'outline' | 'butter' | 'pink' | 'lilac' | 'sage' | 'tab';
  size?: 'sm' | 'md' | 'lg';
  href?: string;
  asLink?: boolean;
}

const variantBgMap: Record<NonNullable<PillButtonProps['variant']>, string> = {
  primary: 'bg-sage',
  sage: 'bg-sage',
  outline: 'bg-card',
  butter: 'bg-butter',
  pink: 'bg-pink',
  lilac: 'bg-lilac',
  tab: 'bg-card',
};

const sizeClasses = {
  sm: 'px-4 py-1.5 text-sm min-h-[38px] rounded-[12px]',
  md: 'px-6 py-2.5 text-base min-h-[48px] rounded-[14px]',
  lg: 'px-8 py-3.5 text-lg min-h-[52px] rounded-[14px]',
};

export default function PillButton({
  variant = 'primary',
  size = 'md',
  href,
  className = '',
  children,
  ...buttonProps
}: PillButtonProps) {
  const isTab = variant === 'tab';
  const baseClasses = isTab
    ? `tb ${className}`
    : `bt ${variantBgMap[variant]} ${sizeClasses[size]} ${className}`;

  if (href) {
    return (
      <Link href={href} className={baseClasses}>
        {children}
      </Link>
    );
  }

  return (
    <button className={baseClasses} {...buttonProps}>
      {children}
    </button>
  );
}
