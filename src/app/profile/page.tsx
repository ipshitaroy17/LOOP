'use client';

import React, { useState } from 'react';
import { MOCK_PROFILE_DEFAULTS, MOCK_WEEKLY_STREAK } from '@/lib/mock/profile';

export default function ProfilePage() {
  const [displayName, setDisplayName] = useState(MOCK_PROFILE_DEFAULTS.displayName);
  const [bio, setBio] = useState(
    `${MOCK_PROFILE_DEFAULTS.handle}, ${MOCK_PROFILE_DEFAULTS.email}`
  );
  const [editOpen, setEditOpen] = useState(false);
  const [nameInput, setNameInput] = useState('');
  const [bioInput, setBioInput] = useState('');
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (nameInput.trim()) setDisplayName(nameInput.trim());
    if (bioInput.trim()) setBio(bioInput.trim());
    setEditOpen(false);
    setToastMsg('Profile saved (preview only)');
    setTimeout(() => setToastMsg(null), 2500);
  };

  return (
    <div className="w-full flex flex-col gap-6 pb-12">
      {/* Header Banner */}
      <div className="flex items-center gap-2">
        <span className="tag bg-butter text-xs">Preview</span>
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
          <h1 className="font-display font-bold text-3xl sm:text-4xl text-ink">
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
          <button type="submit" className="bt bg-sage px-6">
            Save
          </button>
        </form>
      )}

      {/* Project Counts */}
      <div className="g3">
        <div className="c bg-pink p-5 text-center">
          <div className="font-display font-bold text-4xl">
            {MOCK_PROFILE_DEFAULTS.planned}
          </div>
          <p className="text-sm font-medium">Planned</p>
        </div>
        <div className="c bg-butter p-5 text-center">
          <div className="font-display font-bold text-4xl">
            {MOCK_PROFILE_DEFAULTS.inProgress}
          </div>
          <p className="text-sm font-medium">In progress</p>
        </div>
        <div className="c bg-sage p-5 text-center">
          <div className="font-display font-bold text-4xl">
            {MOCK_PROFILE_DEFAULTS.completed}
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
                  MOCK_WEEKLY_STREAK[k] ? 'bg-sage' : 'bg-card'
                }`}
              >
                {d}
              </div>
            ))}
          </div>
          <p className="text-xs text-ink/75">
            Sample streak. Days you stitched are filled.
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
                strokeDasharray="301.6"
                strokeDashoffset="201"
                transform="rotate(-90 60 60)"
              />
            </svg>
            <div>
              <div className="font-display font-bold text-3xl">1 of 3</div>
              <p className="text-sm text-ink/80">projects finished this month</p>
            </div>
          </div>
        </div>

        <div className="c bg-sage p-5 flex flex-col gap-3 lg:col-span-2">
          <h2 className="font-display font-bold text-2xl">Badges</h2>
          <div className="flex gap-2.5 flex-wrap">
            <span className="tag bg-card text-xs">First stitch</span>
            <span className="tag bg-butter text-xs">First project done</span>
            <span className="tag bg-card text-xs opacity-60">7-day streak</span>
            <span className="tag bg-card text-xs opacity-60">Helped a maker</span>
          </div>
        </div>
      </div>
    </div>
  );
}
