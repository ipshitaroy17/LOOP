'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import {
  MOCK_MAKE_OPTIONS,
  MOCK_PROPOSED_PATTERN,
} from '@/lib/mock/make';

export default function MakeThisPage() {
  const [selectedOption, setSelectedOption] = useState<string>(MOCK_MAKE_OPTIONS[0]);
  const [fileName, setFileName] = useState<string>('Click to choose a photo');
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [details, setDetails] = useState('');
  const [status, setStatus] = useState<'idle' | 'analyzing' | 'done'>('idle');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setErrorMsg(null);
    setFileName(file.name);
    setPreviewUrl(URL.createObjectURL(file));
  };

  const handleGenerate = () => {
    if (!previewUrl) {
      setErrorMsg('Choose a photo first!');
      return;
    }
    setErrorMsg(null);
    setStatus('analyzing');
    setTimeout(() => {
      setStatus('done');
    }, 1000);
  };

  return (
    <div className="w-full flex flex-col gap-6 pb-12">
      <div className="flex flex-col gap-2">
        <div className="flex items-center gap-2">
          <span className="tag bg-butter text-xs">Preview</span>
          <span className="tag bg-pink text-xs">Upload a photo</span>
        </div>
        <h1 className="font-display font-bold text-3xl sm:text-5xl text-ink leading-tight">
          I want to make this
        </h1>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
        {/* Left: Upload & Options */}
        <div className="flex flex-col gap-4">
          <label className="c bg-pink min-h-[220px] flex flex-col items-center justify-center gap-3 cursor-pointer text-center p-6">
            <input
              type="file"
              accept="image/*"
              onChange={handleFileChange}
              hidden
            />
            <span className="font-display font-bold text-xl text-ink">
              {fileName}
            </span>
            {previewUrl && (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={previewUrl}
                alt="Preview of your photo"
                className="max-w-full max-h-[180px] border-3 border-ink rounded-[12px]"
              />
            )}
          </label>

          <div className="flex gap-2 flex-wrap">
            {MOCK_MAKE_OPTIONS.map((opt) => (
              <button
                key={opt}
                type="button"
                onClick={() => setSelectedOption(opt)}
                className={`tb text-xs px-3.5 py-1.5 min-h-[38px] ${
                  selectedOption === opt ? 'on bg-butter' : 'bg-card'
                }`}
              >
                {opt}
              </button>
            ))}
          </div>

          <input
            type="text"
            value={details}
            onChange={(e) => setDetails(e.target.value)}
            placeholder="Size, colours, yarn (optional)"
            aria-label="Extra details"
            className="in"
          />

          {errorMsg && (
            <span className="tag bg-pink text-xs self-start" role="alert">
              {errorMsg}
            </span>
          )}

          <button
            type="button"
            onClick={handleGenerate}
            className="bt bg-sage text-lg"
          >
            Generate proposal
          </button>
        </div>

        {/* Right: Result Area */}
        <div>
          {status === 'idle' && (
            <div className="c bg-card p-6 flex flex-col gap-2">
              <h2 className="font-display font-bold text-xl text-ink">
                Your proposal appears here
              </h2>
              <p className="text-sm sm:text-base text-ink/80">
                A photo cannot show hidden stitches or the back, so you get a proposed pattern, not an exact copy.
              </p>
            </div>
          )}

          {status === 'analyzing' && (
            <div className="c bg-card p-6 flex flex-col gap-3">
              <h2 className="font-display font-bold text-xl text-ink">
                Analysing shape and colours...
              </h2>
              <div className="pl w-full">
                <b style={{ width: '75%' }} />
              </div>
            </div>
          )}

          {status === 'done' && (
            <div className="c bg-lilac p-6 flex flex-col gap-3">
              <span className="tag bg-butter text-xs self-start">
                Proposed pattern, sample output
              </span>
              <h2 className="font-display font-bold text-xl text-ink">
                Option: {selectedOption}
              </h2>

              <h3 className="font-display font-bold text-base">Materials</h3>
              <p className="text-sm">{MOCK_PROPOSED_PATTERN.materials}</p>

              <h3 className="font-display font-bold text-base">Steps</h3>
              <ol className="list-decimal pl-5 text-sm flex flex-col gap-1">
                {MOCK_PROPOSED_PATTERN.steps.map((s) => (
                  <li key={s}>{s}</li>
                ))}
              </ol>

              <span className="tag bg-pink text-xs self-start">
                Stitch counts not confirmed
              </span>

              <h3 className="font-display font-bold text-base">
                Video candidates
              </h3>
              <div className="flex gap-2 flex-wrap">
                {MOCK_PROPOSED_PATTERN.videoCandidates.map((c) => (
                  <span key={c} className="tag bg-card text-xs">
                    {c}
                  </span>
                ))}
              </div>

              <div className="pt-2">
                <Link
                  href="/projects/beginner-practice-square"
                  className="bt bg-sage text-sm"
                >
                  Open in workspace →
                </Link>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
