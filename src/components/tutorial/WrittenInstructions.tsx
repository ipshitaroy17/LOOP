'use client';

import { useState } from 'react';
import type { MaterialItem, PatternStep } from '@/lib/tutorials/types';

export interface WrittenInstructionsProps {
  terminology: string;
  materialsDetails?: MaterialItem[];
  abbreviations?: Record<string, string>;
  steps?: PatternStep[];
  patternSourceTitle?: string | null;
  patternSourceAuthor?: string | null;
  patternLicense?: string | null;
  className?: string;
}

export default function WrittenInstructions({
  terminology,
  materialsDetails = [],
  abbreviations = {},
  steps = [],
  patternSourceTitle,
  patternSourceAuthor,
  className = '',
}: WrittenInstructionsProps) {
  const [selectedTerms, setSelectedTerms] = useState<'US' | 'UK'>(
    terminology === 'UK' ? 'UK' : 'US'
  );

  const sortedSteps = [...steps].sort((a, b) => a.stepNumber - b.stepNumber);
  const hasSteps = sortedSteps.length > 0;
  const hasMaterials = materialsDetails && materialsDetails.length > 0;
  const hasAbbreviations = abbreviations && Object.keys(abbreviations).length > 0;

  const formatTerms = (text: string) =>
    selectedTerms === 'UK' ? text.replace(/\bsc\b/g, 'dc') : text;

  if (!hasSteps) {
    return (
      <section
        className={`c bg-lilac p-6 sm:p-8 text-ink ${className}`}
        aria-label="Written instructions status"
      >
        <span className="tag bg-card text-xs mb-3">Coming soon</span>
        <h2 className="font-display text-2xl font-bold text-ink mb-1">
          Written instructions — coming soon
        </h2>
        <p className="font-body text-base text-ink/80">
          Step-by-step written instructions, materials lists, and stitch counts for this lesson
          are currently in preparation.
        </p>
      </section>
    );
  }

  return (
    <div className={`flex flex-col gap-6 ${className}`}>
      {/* ── Terminology Toggle ── */}
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => setSelectedTerms('US')}
            className={`tb text-xs px-4 py-1.5 min-h-[38px] ${
              selectedTerms === 'US' ? 'on bg-butter' : 'bg-card'
            }`}
          >
            US terms
          </button>
          <button
            type="button"
            onClick={() => setSelectedTerms('UK')}
            className={`tb text-xs px-4 py-1.5 min-h-[38px] ${
              selectedTerms === 'UK' ? 'on bg-butter' : 'bg-card'
            }`}
          >
            UK terms
          </button>
        </div>
        <span className="tag bg-butter text-xs">US sc is UK dc</span>
      </div>

      {/* ── Materials ── */}
      {hasMaterials && (
        <section className="c bg-card p-5 sm:p-6">
          <h2 className="font-display font-bold text-xl text-ink mb-3">
            Materials &amp; Tools
          </h2>
          <ul className="flex flex-col gap-2 text-sm sm:text-base">
            {materialsDetails.map((mat, idx) => (
              <li key={idx} className="flex items-start gap-2">
                <span className="font-bold text-ink">•</span>
                <span>
                  <strong className="text-ink">{mat.item}</strong>
                  {mat.quantity ? ` (${mat.quantity})` : ''}
                  {mat.notes ? ` — ${mat.notes}` : ''}
                </span>
              </li>
            ))}
          </ul>
        </section>
      )}

      {/* ── Abbreviations ── */}
      {hasAbbreviations && (
        <section className="c bg-lilac p-5 sm:p-6">
          <h2 className="font-display font-bold text-xl text-ink mb-3">
            Abbreviations ({selectedTerms})
          </h2>
          <div className="flex flex-wrap gap-2">
            {Object.entries(abbreviations).map(([abbr, desc]) => (
              <span key={abbr} className="tag bg-card text-xs">
                <strong>{abbr}</strong>: {desc}
              </span>
            ))}
          </div>
        </section>
      )}

      {/* ── Pattern Steps ── */}
      <section className="c bg-card p-5 sm:p-6 flex flex-col gap-3">
        <h2 className="font-display font-bold text-xl text-ink mb-1">
          Pattern Instructions
        </h2>

        <div className="flex flex-col gap-2.5">
          {sortedSteps.map((step) => (
            <div
              key={step.id}
              className="border-3 border-ink rounded-[12px] p-3.5 bg-cream/60 flex flex-col gap-1"
            >
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <span className="font-display font-bold text-sm text-ink">
                  {step.stepIdentifier || `Step ${step.stepNumber}`}
                </span>
                {step.stitchCount && (
                  <span className="tag bg-butter text-xs px-2.5 py-0">
                    {step.stitchCount}
                  </span>
                )}
              </div>
              {step.title && (
                <p className="font-display font-bold text-base text-ink">
                  {step.title}
                </p>
              )}
              <p className="text-base text-ink leading-relaxed">
                {formatTerms(step.instruction)}
              </p>
              {step.notes && (
                <p className="text-xs font-medium text-ink/75 mt-1">
                  Tip: {step.notes}
                </p>
              )}
            </div>
          ))}
        </div>

        {(patternSourceTitle || patternSourceAuthor) && (
          <p className="text-xs text-ink/60 pt-2 border-t-3 border-dashed border-ink/20">
            Pattern source: {patternSourceTitle || 'Knots Original'}
            {patternSourceAuthor ? ` by ${patternSourceAuthor}` : ''}
          </p>
        )}
      </section>
    </div>
  );
}
