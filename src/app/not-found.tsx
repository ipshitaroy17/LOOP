'use client';

import React, { useEffect, useRef } from 'react';
import Link from 'next/link';
import gsap from 'gsap';

export default function NotFound() {
  const numRef = useRef<HTMLDivElement>(null);
  const cardRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (
      typeof window === 'undefined' ||
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    ) {
      return;
    }

    const ctx = gsap.context(() => {
      if (cardRef.current) {
        gsap.from(cardRef.current, {
          scale: 0.85,
          rotate: -3,
          opacity: 0,
          duration: 0.65,
          ease: 'elastic.out(1, 0.55)',
        });
      }
      if (numRef.current) {
        gsap.to(numRef.current, {
          rotation: 4,
          yoyo: true,
          repeat: -1,
          duration: 1.4,
          ease: 'sine.inOut',
        });
      }
    });

    return () => ctx.revert();
  }, []);

  return (
    <div className="min-h-[70vh] flex items-center justify-center px-4 py-12">
      <div
        ref={cardRef}
        className="c bg-lilac max-w-lg w-full p-10 sm:p-12 text-center flex flex-col items-center gap-4"
      >
        <div
          ref={numRef}
          className="font-display font-bold text-8xl sm:text-9xl leading-none text-ink select-none"
        >
          404
        </div>
        <h1 className="font-display font-bold text-3xl sm:text-4xl text-ink">
          That loop came undone
        </h1>
        <p className="text-base text-ink/85">
          We could not find that page. Let&apos;s get you back to your stitches.
        </p>
        <div className="pt-2 flex gap-3 flex-wrap justify-center">
          <Link href="/dashboard" className="bt bg-sage text-base">
            Back to dashboard
          </Link>
          <Link href="/explore" className="bt bg-card text-base">
            Explore patterns
          </Link>
        </div>
      </div>
    </div>
  );
}
