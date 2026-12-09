'use client';

import React, { useEffect, useState, useTransition } from 'react';
import type { UserSettings } from '@/lib/firebase/types';
import { saveUserSettingsAction } from './actions';

function ToggleSwitch({
  label,
  checked,
  onChange,
}: {
  label: string;
  checked: boolean;
  onChange: (next: boolean) => void;
}) {
  return (
    <div className="flex justify-between items-center gap-3">
      <p className="font-bold text-sm sm:text-base text-ink">{label}</p>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        aria-label={label}
        onClick={() => onChange(!checked)}
        className="sw"
      >
        <i />
      </button>
    </div>
  );
}

interface SettingsClientProps {
  initialSettings: UserSettings;
}

export default function SettingsClient({ initialSettings }: SettingsClientProps) {
  const [level, setLevel] = useState(initialSettings.experience_level || 'Beginner');
  const [style, setStyle] = useState(initialSettings.learning_style || 'Both');
  const [terms, setTerms] = useState<'US terms' | 'UK terms'>(
    initialSettings.stitch_terms === 'UK' ? 'UK terms' : 'US terms'
  );
  const [units, setUnits] = useState<'mm' | 'inches'>(
    initialSettings.units === 'inches' ? 'inches' : 'mm'
  );

  const [pauseVideo, setPauseVideo] = useState(initialSettings.pause_video ?? true);
  const [simpleLang, setSimpleLang] = useState(initialSettings.simple_lang ?? true);
  const [reminders, setReminders] = useState(initialSettings.reminders ?? true);
  const [replies, setReplies] = useState(initialSettings.replies ?? true);
  const [highContrast, setHighContrast] = useState(initialSettings.high_contrast ?? false);
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const [, startTransition] = useTransition();

  useEffect(() => {
    if (typeof document !== 'undefined') {
      document.body.classList.toggle('hc', highContrast);
    }
  }, [highContrast]);

  const notify = (msg: string) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(null), 2200);
  };

  const persist = (patch: Partial<UserSettings>) => {
    const nextSettings: UserSettings = {
      experience_level: level,
      learning_style: style,
      stitch_terms: terms === 'UK terms' ? 'UK' : 'US',
      units,
      pause_video: pauseVideo,
      simple_lang: simpleLang,
      reminders,
      replies,
      high_contrast: highContrast,
      ...patch,
    };

    startTransition(async () => {
      const res = await saveUserSettingsAction(nextSettings);
      if (res.success) {
        notify('Saved');
      } else {
        notify(res.error || 'Could not save settings');
      }
    });
  };

  const toggleHighContrast = (next: boolean) => {
    setHighContrast(next);
    if (typeof document !== 'undefined') {
      document.body.classList.toggle('hc', next);
    }
    persist({ high_contrast: next });
  };

  return (
    <div className="w-full flex flex-col gap-6 pb-12">
      <div className="flex flex-col gap-2">
        <div className="flex items-center gap-2">
          <span className="tag bg-butter text-xs">Saved</span>
          <span className="tag bg-lilac text-xs">Make Knots yours</span>
        </div>
        <h1 className="dsp text-3xl sm:text-5xl text-ink leading-tight">
          Settings
        </h1>
      </div>

      {toastMsg && (
        <div className="tag bg-sage text-xs self-start">{toastMsg}</div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
        {/* Learning */}
        <div className="c bg-lilac p-5 flex flex-col gap-3">
          <h2 className="font-display font-bold text-2xl">Learning</h2>

          <p className="font-bold text-sm">Experience level</p>
          <div className="flex gap-2 flex-wrap">
            {['Complete beginner', 'Beginner', 'Intermediate', 'Experienced'].map((opt) => (
              <button
                key={opt}
                type="button"
                onClick={() => {
                  setLevel(opt);
                  persist({ experience_level: opt });
                }}
                className={`tb text-xs px-3 py-1 min-h-[36px] ${
                  level === opt ? 'on bg-butter' : 'bg-card'
                }`}
              >
                {opt}
              </button>
            ))}
          </div>

          <p className="font-bold text-sm">How you like to learn</p>
          <div className="flex gap-2 flex-wrap">
            {['Video', 'Written patterns', 'Both', 'Step by step'].map((opt) => (
              <button
                key={opt}
                type="button"
                onClick={() => {
                  setStyle(opt);
                  persist({ learning_style: opt });
                }}
                className={`tb text-xs px-3 py-1 min-h-[36px] ${
                  style === opt ? 'on bg-butter' : 'bg-card'
                }`}
              >
                {opt}
              </button>
            ))}
          </div>

          <p className="font-bold text-sm">Stitch terms</p>
          <div className="flex gap-2 flex-wrap">
            {(['US terms', 'UK terms'] as const).map((opt) => (
              <button
                key={opt}
                type="button"
                onClick={() => {
                  setTerms(opt);
                  persist({ stitch_terms: opt === 'UK terms' ? 'UK' : 'US' });
                }}
                className={`tb text-xs px-3 py-1 min-h-[36px] ${
                  terms === opt ? 'on bg-butter' : 'bg-card'
                }`}
              >
                {opt}
              </button>
            ))}
          </div>

          <p className="font-bold text-sm">Units</p>
          <div className="flex gap-2 flex-wrap">
            {(['mm', 'inches'] as const).map((opt) => (
              <button
                key={opt}
                type="button"
                onClick={() => {
                  setUnits(opt);
                  persist({ units: opt });
                }}
                className={`tb text-xs px-3 py-1 min-h-[36px] ${
                  units === opt ? 'on bg-butter' : 'bg-card'
                }`}
              >
                {opt}
              </button>
            ))}
          </div>
        </div>

        {/* AI Coach & Notifications */}
        <div className="flex flex-col gap-6">
          <div className="c bg-sage p-5 flex flex-col gap-3">
            <h2 className="font-display font-bold text-2xl">AI Coach</h2>
            <ToggleSwitch
              label="Pause video when I ask"
              checked={pauseVideo}
              onChange={(next) => {
                setPauseVideo(next);
                persist({ pause_video: next });
              }}
            />
            <ToggleSwitch
              label="Simple language by default"
              checked={simpleLang}
              onChange={(next) => {
                setSimpleLang(next);
                persist({ simple_lang: next });
              }}
            />
          </div>

          <div className="c bg-butter p-5 flex flex-col gap-3">
            <h2 className="font-display font-bold text-2xl">Notifications</h2>
            <ToggleSwitch
              label="Practice reminders"
              checked={reminders}
              onChange={(next) => {
                setReminders(next);
                persist({ reminders: next });
              }}
            />
            <ToggleSwitch
              label="Replies and likes"
              checked={replies}
              onChange={(next) => {
                setReplies(next);
                persist({ replies: next });
              }}
            />
          </div>

          <div className="c bg-card p-5 flex flex-col gap-3">
            <h2 className="font-display font-bold text-2xl">Accessibility &amp; Account</h2>
            <ToggleSwitch
              label="Stronger outlines"
              checked={highContrast}
              onChange={toggleHighContrast}
            />
            <form action="/auth/signout" method="POST" className="pt-2">
              <button type="submit" className="bt bg-pink w-full">
                Log out
              </button>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}
