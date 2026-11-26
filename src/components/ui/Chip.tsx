import React from 'react';

export interface ChipProps extends React.HTMLAttributes<HTMLSpanElement> {
  variant?:
    | 'default'
    | 'butter'
    | 'butter-light'
    | 'sage'
    | 'sage-light'
    | 'blush'
    | 'blush-light'
    | 'pink'
    | 'lilac'
    | 'lilac-light'
    | 'outline'
    | 'white'
    | 'card';
  size?: 'sm' | 'md';
}

const variantClasses: Record<NonNullable<ChipProps['variant']>, string> = {
  default: 'bg-butter',
  butter: 'bg-butter',
  'butter-light': 'bg-butter',
  sage: 'bg-sage',
  'sage-light': 'bg-sage',
  blush: 'bg-pink',
  'blush-light': 'bg-pink',
  pink: 'bg-pink',
  lilac: 'bg-lilac',
  'lilac-light': 'bg-lilac',
  outline: 'bg-card',
  white: 'bg-card',
  card: 'bg-card',
};

const sizeClasses = {
  sm: 'px-2.5 py-0.5 text-xs',
  md: 'px-3.5 py-1 text-sm',
};

export default function Chip({
  variant = 'default',
  size = 'md',
  className = '',
  children,
  ...props
}: ChipProps) {
  return (
    <span
      className={`tag select-none ${variantClasses[variant]} ${sizeClasses[size]} ${className}`}
      {...props}
    >
      {children}
    </span>
  );
}
