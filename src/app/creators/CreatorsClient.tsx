'use client';

import React, { useState, useTransition } from 'react';
import Link from 'next/link';
import { MOCK_CREATORS } from '@/lib/mock/creators';
import { toggleFollowCreatorAction } from './actions';

const CATEGORIES = ['All', 'Amigurumi', 'Flowers', 'Bags', 'Home decor', 'Keychains', 'Clothing'];

interface CreatorsClientProps {
  authenticated: boolean;
  initialFollowedIds: string[];
}

export default function CreatorsClient({
  authenticated,
  initialFollowedIds,
}: CreatorsClientProps) {
  const [filter, setFilter] = useState('All');
  const [followed, setFollowed] = useState<Record<string, boolean>>(() =>
    Object.fromEntries(initialFollowedIds.map((id) => [id, true]))
  );
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const filtered = MOCK_CREATORS.filter(
    (c) => filter === 'All' || c.specialty === filter
  );

  const handleToggleFollow = (creatorId: string) => {
    setErrorMsg(null);
    startTransition(async () => {
      const res = await toggleFollowCreatorAction(creatorId);
      if (!res.success) {
        setErrorMsg(res.error || 'Could not update follow status.');
        return;
      }
      setFollowed((prev) => ({ ...prev, [creatorId]: Boolean(res.following) }));
    });
  };

  return (
    <div className="w-full flex flex-col gap-6 pb-12">
      <div className="flex flex-col gap-2">
        <div className="flex items-center gap-2">
          <span className="tag bg-butter text-xs">Makers</span>
          <span className="tag bg-lilac text-xs">Follow makers</span>
        </div>
        <h1 className="font-display font-bold text-3xl sm:text-5xl text-ink leading-tight">
          Creators
        </h1>
      </div>

      {/* Featured Creator */}
      <div className="c bg-lilac p-6 flex gap-5 items-center flex-wrap">
        <div className="c bg-pink w-[72px] h-[72px] rounded-[12px] flex items-center justify-center font-display font-bold text-3xl shadow-[3px_3px_0_#2A2528] shrink-0">
          M
        </div>
        <div className="flex-1 min-w-[200px]">
          <span className="tag bg-butter text-xs mb-2">Featured creator</span>
          <h2 className="font-display font-bold text-2xl sm:text-3xl text-ink">
            Mira Knots
          </h2>
          <p className="text-sm sm:text-base text-ink/85">
            Beginner-friendly amigurumi with a video and pattern for every project.
          </p>
        </div>
      </div>

      {errorMsg && (
        <div className="flex items-center gap-3 flex-wrap">
          <span className="tag bg-pink text-xs">{errorMsg}</span>
          {!authenticated && (
            <Link href="/login?redirect=/creators" className="text-xs font-bold underline">
              Sign in →
            </Link>
          )}
        </div>
      )}

      {/* Category Pills */}
      <div className="flex gap-2.5 flex-wrap">
        {CATEGORIES.map((cat) => (
          <button
            key={cat}
            type="button"
            onClick={() => setFilter(cat)}
            className={`tb text-xs px-4 py-1.5 min-h-[38px] ${
              filter === cat ? 'on bg-butter' : 'bg-card'
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      {/* Creators Grid */}
      <div className="g3">
        {filtered.map((c) => {
          const isFollowing = Boolean(followed[c.id]);
          return (
            <div key={c.id} className="c bg-card p-5 flex flex-col gap-3">
              <div className="flex gap-3 items-center">
                <div
                  className={`c ${c.color} w-12 h-12 rounded-[10px] flex items-center justify-center font-display font-bold text-xl shadow-[3px_3px_0_#2A2528] shrink-0`}
                >
                  {c.name[0]}
                </div>
                <div>
                  <h3 className="font-display font-bold text-lg text-ink">
                    {c.name}
                  </h3>
                  <span className={`tag ${c.color} text-xs px-2.5 py-0`}>
                    {c.specialty}
                  </span>
                </div>
              </div>

              <button
                type="button"
                disabled={isPending}
                onClick={() => handleToggleFollow(c.id)}
                className={`bt py-2 text-sm min-h-[42px] ${
                  isFollowing ? 'bg-sage' : 'bg-card'
                }`}
              >
                {isFollowing ? 'Following' : 'Follow'}
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
}
