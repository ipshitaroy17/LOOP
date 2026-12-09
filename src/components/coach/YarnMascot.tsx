'use client';

import React from 'react';

export type MascotExpression =
  | 'happy'
  | 'thinking'
  | 'confused'
  | 'excited'
  | 'sleeping';

interface YarnMascotProps {
  expression?: MascotExpression;
  size?: number;
  className?: string;
  label?: string;
}

/**
 * Reusable LOOP AI Coach yarn-ball mascot SVG.
 * Pastel pink (#F7C4D0) with bold ink outlines (#2A2528), visible yarn strands,
 * blush cheeks, and 5 expressive states.
 */
export default function YarnMascot({
  expression = 'happy',
  size = 56,
  className = '',
  label = 'Knots Yarn Buddy mascot',
}: YarnMascotProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 80 80"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      role="img"
      aria-label={label}
      className={className}
    >
      {/* Dangling yarn tail */}
      <path
        d="M64 56 C71 58, 75 65, 69 70 C65 73, 60 70, 58 72"
        stroke="#2A2528"
        strokeWidth="3.5"
        strokeLinecap="round"
        fill="none"
      />
      <path
        d="M64 56 C71 58, 75 65, 69 70"
        stroke="#F7C4D0"
        strokeWidth="1.5"
        strokeLinecap="round"
        fill="none"
      />

      {/* Main pastel pink yarn ball body */}
      <circle
        cx="40"
        cy="42"
        r="28"
        fill="#F7C4D0"
        stroke="#2A2528"
        strokeWidth="3.5"
      />

      {/* Soft upper highlight */}
      <path
        d="M20 30 C24 21, 35 17, 46 18"
        stroke="#FDE6EC"
        strokeWidth="3"
        strokeLinecap="round"
      />

      {/* Visible yarn strands wrapping the ball */}
      <path
        d="M15 31 C28 24, 48 22, 63 29"
        stroke="#2A2528"
        strokeWidth="2.4"
        strokeLinecap="round"
      />
      <path
        d="M18 24 C32 16, 48 16, 59 22"
        stroke="#2A2528"
        strokeWidth="2.2"
        strokeLinecap="round"
      />
      <path
        d="M13 46 C20 55, 30 62, 42 66"
        stroke="#2A2528"
        strokeWidth="2.2"
        strokeLinecap="round"
      />
      <path
        d="M52 20 C60 29, 64 43, 61 56"
        stroke="#2A2528"
        strokeWidth="2.2"
        strokeLinecap="round"
      />

      {/* Blush cheeks */}
      <ellipse cx="25" cy="48" rx="4.2" ry="2.6" fill="#F08DA5" opacity="0.85" />
      <ellipse cx="53" cy="48" rx="4.2" ry="2.6" fill="#F08DA5" opacity="0.85" />

      {/* Eyes & Mouth by expression */}
      {expression === 'happy' && (
        <>
          <circle cx="31" cy="41" r="3" fill="#2A2528" />
          <circle cx="47" cy="41" r="3" fill="#2A2528" />
          <circle cx="32" cy="39.8" r="1" fill="#FFFDF6" />
          <circle cx="48" cy="39.8" r="1" fill="#FFFDF6" />
          <path
            d="M34 48 C36.5 52, 41.5 52, 44 48"
            stroke="#2A2528"
            strokeWidth="2.8"
            strokeLinecap="round"
          />
        </>
      )}

      {expression === 'excited' && (
        <>
          {/* Happy arch / sparkle eyes */}
          <path
            d="M27.5 42 C29 37.5, 33 37.5, 34.5 42"
            stroke="#2A2528"
            strokeWidth="2.8"
            strokeLinecap="round"
          />
          <path
            d="M43.5 42 C45 37.5, 49 37.5, 50.5 42"
            stroke="#2A2528"
            strokeWidth="2.8"
            strokeLinecap="round"
          />
          <path
            d="M33 47.5 C35 53.5, 43 53.5, 45 47.5 Z"
            fill="#2A2528"
          />
          {/* Little sparkle */}
          <path
            d="M66 14 L67.5 18 L71.5 19.5 L67.5 21 L66 25 L64.5 21 L60.5 19.5 L64.5 18 Z"
            fill="#FBE9A0"
            stroke="#2A2528"
            strokeWidth="1.5"
          />
        </>
      )}

      {expression === 'thinking' && (
        <>
          <circle cx="32" cy="40" r="2.8" fill="#2A2528" />
          <circle cx="48" cy="40" r="2.8" fill="#2A2528" />
          <circle cx="33" cy="39" r="0.9" fill="#FFFDF6" />
          <circle cx="49" cy="39" r="0.9" fill="#FFFDF6" />
          <path
            d="M35 49.5 Q39 47.5 43 49.5"
            stroke="#2A2528"
            strokeWidth="2.6"
            strokeLinecap="round"
          />
          {/* Thought bubbles */}
          <circle cx="62" cy="18" r="2.2" fill="#FFFDF6" stroke="#2A2528" strokeWidth="1.8" />
          <circle cx="68" cy="12" r="3.4" fill="#FFFDF6" stroke="#2A2528" strokeWidth="1.8" />
        </>
      )}

      {expression === 'confused' && (
        <>
          <path d="M27 36 L34 38" stroke="#2A2528" strokeWidth="2.4" strokeLinecap="round" />
          <path d="M44 37 L51 35" stroke="#2A2528" strokeWidth="2.4" strokeLinecap="round" />
          <circle cx="31" cy="42" r="2.7" fill="#2A2528" />
          <circle cx="47" cy="42" r="2.7" fill="#2A2528" />
          <circle cx="39" cy="49.5" r="2.5" stroke="#2A2528" strokeWidth="2.4" fill="none" />
          <text
            x="62"
            y="22"
            fill="#2A2528"
            fontSize="14"
            fontWeight="800"
            fontFamily="sans-serif"
          >
            ?
          </text>
        </>
      )}

      {expression === 'sleeping' && (
        <>
          <path
            d="M27.5 41.5 C29 44.5, 33 44.5, 34.5 41.5"
            stroke="#2A2528"
            strokeWidth="2.6"
            strokeLinecap="round"
          />
          <path
            d="M43.5 41.5 C45 44.5, 49 44.5, 50.5 41.5"
            stroke="#2A2528"
            strokeWidth="2.6"
            strokeLinecap="round"
          />
          <path
            d="M36.5 49 C38 50.5, 40 50.5, 41.5 49"
            stroke="#2A2528"
            strokeWidth="2.4"
            strokeLinecap="round"
          />
          <text
            x="61"
            y="21"
            fill="#2A2528"
            fontSize="12"
            fontWeight="800"
            fontFamily="sans-serif"
          >
            z
          </text>
        </>
      )}
    </svg>
  );
}
