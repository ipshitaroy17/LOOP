'use client';

import React, { useState } from 'react';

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

export default function SettingsPage() {
  const [level, setLevel] = useState('Beginner');
  const [style, setStyle] = useState('Both');
  const [terms, setTerms] = useState('US terms');
  const [units, setUnits] = useState('mm');

  const [pauseVideo, setPauseVideo] = useState(true);
  const [simpleLang, setSimpleLang] = useState(true);
  const [reminders, setReminders] = useState(true);
  const [replies, setReplies] = useState(true);
  const [highContrast, setHighContrast] = useState(false);
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  const notify = (msg: string) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(null), 2200);
  };

  const toggleHighContrast = (next: boolean) => {
    setHighContrast(next);
    if (typeof document !== 'undefined') {
      document.body.classList.toggle('hc', next);
    }
  };

  return (
    <div className="w-full flex flex-col gap-6 pb-12">
      <div className="flex flex-col gap-2">
        <div className="flex items-center gap-2">
          <span className="tag bg-butter text-xs">Preview</span>
          <span className="tag bg-lilac text-xs">Make LOOP yours</span>
        </div>
        <h1 className="font-display font-bold text-3xl sm:text-5xl text-ink leading-tight">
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
                  notify('Saved (preview)');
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
                  notify('Saved (preview)');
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
            {['US terms', 'UK terms'].map((opt) => (
              <button
                key={opt}
                type="button"
                onClick={() => {
                  setTerms(opt);
                  notify('Saved (preview)');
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
            {['mm', 'inches'].map((opt) => (
              <button
                key={opt}
                type="button"
                onClick={() => {
                  setUnits(opt);
                  notify('Saved (preview)');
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
              onChange={setPauseVideo}
            />
            <ToggleSwitch
              label="Simple language by default"
              checked={simpleLang}
              onChange={setSimpleLang}
            />
          </div>

          <div className="c bg-butter p-5 flex flex-col gap-3">
            <h2 className="font-display font-bold text-2xl">Notifications</h2>
            <ToggleSwitch
              label="Practice reminders"
              checked={reminders}
              onChange={setReminders}
            />
            <ToggleSwitch
              label="Replies and likes"
              checked={replies}
              onChange={setReplies}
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
