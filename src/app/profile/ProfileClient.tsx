'use client';

import React, { useState, useTransition } from 'react';
import type { UserProfileViewData } from './actions';
import { updateUserProfileAction } from './actions';

const SAMPLE_WEEKLY_STREAK = [true, true, true, false, true, true, false];

interface ProfileClientProps {
  initialProfile: UserProfileViewData;
}

export default function ProfileClient({ initialProfile }: ProfileClientProps) {
  const [displayName, setDisplayName] = useState(initialProfile.displayName);
  const [bio, setBio] = useState(
    initialProfile.bio || initialProfile.email || 'Crochet maker on Knots'
  );
  const [editOpen, setEditOpen] = useState(false);
  const [nameInput, setNameInput] = useState(initialProfile.displayName);
  const [bioInput, setBioInput] = useState(initialProfile.bio);
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    startTransition(async () => {
      const res = await updateUserProfileAction({
        displayName: nameInput.trim() || undefined,
        bio: bioInput.trim(),
      });

      if (!res.success) {
        setToastMsg(res.error || 'Could not update profile.');
        setTimeout(() => setToastMsg(null), 2500);
        return;
      }

      if (nameInput.trim()) setDisplayName(nameInput.trim());
      setBio(bioInput.trim() || initialProfile.email || 'Crochet maker on Knots');
      setEditOpen(false);
      setToastMsg('Profile saved');
      setTimeout(() => setToastMsg(null), 2500);
    });
  };

  const completed = initialProfile.stats.completedCount;
  const monthlyGoal = 3;
  const progressRatio = Math.min(1, completed / monthlyGoal);
  const circumference = 301.6;
  const dashOffset = circumference * (1 - progressRatio);

  return (
    <div className="w-full flex flex-col gap-6 pb-12">
      {/* Header Banner */}
      <div className="flex items-center gap-2">
        <span className="tag bg-butter text-xs capitalize">
          {initialProfile.experienceLevel}
        </span>
        <span className="tag bg-lilac text-xs">Your corner</span>
      </div>

      <div className="c bg-pink h-28 overflow-hidden relative">
        <svg width="100%" height="100%" aria-hidden="true">
          <defs>
            <pattern id="pp" width="40" height="40" patternUnits="userSpaceOnUse">
              <circle cx="20" cy="20" r="9" fill="none" stroke="#2A2528" strokeWidth="3" />
            </pattern>
          </defs>
          <rect width="100%" height="100%" fill="url(#pp)" opacity="0.35" />
        </svg>
      </div>

      {/* Avatar & Name Row */}
      <div className="flex gap-5 items-center flex-wrap">
        <div className="c bg-lilac w-24 h-24 rounded-[18px] flex items-center justify-center font-display font-bold text-4xl shadow-[4px_4px_0_#2A2528] shrink-0">
          {displayName[0]?.toUpperCase() || 'C'}
        </div>
        <div className="flex-1 min-w-[200px]">
          <h1 className="dsp text-3xl sm:text-4xl text-ink">
            {displayName}
          </h1>
          <p className="text-sm sm:text-base text-ink/80">{bio}</p>
        </div>
        <div className="flex gap-2.5 flex-wrap">
          <button
            type="button"
            onClick={() => setEditOpen(!editOpen)}
            className="bt bg-butter text-sm px-5 py-2.5 min-h-[44px]"
          >
            Edit profile
          </button>
        </div>
      </div>

      {toastMsg && (
        <div className="tag bg-sage text-xs self-start">{toastMsg}</div>
      )}

      {/* Edit Drawer */}
      {editOpen && (
        <form onSubmit={handleSave} className="c bg-card p-4 flex gap-2.5 flex-wrap">
          <input
            value={nameInput}
            onChange={(e) => setNameInput(e.target.value)}
            placeholder="Display name"
            aria-label="Display name"
            className="in flex-1 min-w-[160px]"
          />
          <input
            value={bioInput}
            onChange={(e) => setBioInput(e.target.value)}
            placeholder="Short bio"
            aria-label="Bio"
            className="in flex-[2] min-w-[200px]"
          />
          <button type="submit" disabled={isPending} className="bt bg-sage px-6">
            {isPending ? 'Saving...' : 'Save'}
          </button>
        </form>
      )}

      {/* Project Counts */}
      <div className="g3">
        <div className="c bg-pink p-5 text-center">
          <div className="font-display font-bold text-4xl">
            {initialProfile.stats.savedCount}
          </div>
          <p className="text-sm font-medium">Saved</p>
        </div>
        <div className="c bg-butter p-5 text-center">
          <div className="font-display font-bold text-4xl">
            {initialProfile.stats.inProgressCount}
          </div>
          <p className="text-sm font-medium">In progress</p>
        </div>
        <div className="c bg-sage p-5 text-center">
          <div className="font-display font-bold text-4xl">
            {initialProfile.stats.completedCount}
          </div>
          <p className="text-sm font-medium">Completed</p>
        </div>
      </div>

      {/* Streak, Monthly Goal, Badges */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
        <div className="c bg-butter p-5 flex flex-col gap-3">
          <h2 className="font-display font-bold text-2xl">This week</h2>
          <div className="flex gap-2">
            {['M', 'T', 'W', 'T', 'F', 'S', 'S'].map((d, k) => (
              <div
                key={k}
                className={`c flex-1 aspect-square shadow-[3px_3px_0_#2A2528] rounded-[10px] flex items-center justify-center font-bold ${
                  SAMPLE_WEEKLY_STREAK[k] ? 'bg-sage' : 'bg-card'
                }`}
              >
                {d}
              </div>
            ))}
          </div>
          <p className="text-xs text-ink/75">
            Stash: {initialProfile.stats.yarnCount} yarns, {initialProfile.stats.hookCount} hooks.
          </p>
        </div>

        <div className="c bg-lilac p-5 flex flex-col gap-3">
          <h2 className="font-display font-bold text-2xl">Monthly goal</h2>
          <div className="flex items-center gap-4">
            <svg width="96" height="96" viewBox="0 0 120 120" aria-hidden="true">
              <circle
                cx="60"
                cy="60"
                r="48"
                fill="none"
                stroke="#2A2528"
                strokeWidth="16"
              />
              <circle
                cx="60"
                cy="60"
                r="48"
                fill="none"
                stroke="#BDDBB6"
                strokeWidth="10"
                strokeDasharray={circumference}
                strokeDashoffset={dashOffset}
                transform="rotate(-90 60 60)"
              />
            </svg>
            <div>
              <div className="font-display font-bold text-3xl">
                {completed} of {monthlyGoal}
              </div>
              <p className="text-sm text-ink/80">projects finished this month</p>
            </div>
          </div>
        </div>

        <div className="c bg-sage p-5 flex flex-col gap-3 lg:col-span-2">
          <h2 className="font-display font-bold text-2xl">Badges</h2>
          <div className="flex gap-2.5 flex-wrap">
            <span className="tag bg-card text-xs">First stitch</span>
            <span
              className={`tag text-xs ${
                completed >= 1 ? 'bg-butter' : 'bg-card opacity-60'
              }`}
            >
              First project done
            </span>
            <span className="tag bg-card text-xs opacity-60">7-day streak</span>
            <span className="tag bg-card text-xs opacity-60">Helped a maker</span>
          </div>
        </div>
      </div>
    </div>
  );
}
