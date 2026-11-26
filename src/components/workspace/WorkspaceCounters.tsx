'use client';

import React, { useState, useRef } from 'react';
import gsap from 'gsap';

type CounterKey = 'Rows' | 'Stitches' | 'Repeats';

export default function WorkspaceCounters() {
  const [counts, setCounts] = useState<Record<CounterKey, number>>({
    Rows: 0,
    Stitches: 0,
    Repeats: 0,
  });
  const [history, setHistory] = useState<Array<[CounterKey, number]>>([]);
  const [notes, setNotes] = useState('');
  const [photos, setPhotos] = useState<string[]>([]);
  const valueRefs = useRef<Record<CounterKey, HTMLSpanElement | null>>({
    Rows: null,
    Stitches: null,
    Repeats: null,
  });

  const adjust = (key: CounterKey, delta: number) => {
    setCounts((prev) => {
      if (prev[key] + delta < 0) return prev;
      return { ...prev, [key]: prev[key] + delta };
    });
    if (counts[key] + delta >= 0) {
      setHistory((prev) => [...prev, [key, delta]]);
      const el = valueRefs.current[key];
      if (
        el &&
        typeof window !== 'undefined' &&
        !window.matchMedia('(prefers-reduced-motion: reduce)').matches
      ) {
        gsap.fromTo(
          el,
          { scale: 1.4, y: -4 },
          { scale: 1, y: 0, duration: 0.45, ease: 'elastic.out(1, 0.4)' }
        );
      }
      if (delta > 0 && typeof navigator !== 'undefined' && navigator.vibrate) {
        navigator.vibrate(12);
      }
    }
  };

  const undo = () => {
    setHistory((prev) => {
      if (prev.length === 0) return prev;
      const last = prev[prev.length - 1];
      setCounts((c) => ({
        ...c,
        [last[0]]: Math.max(0, c[last[0]] - last[1]),
      }));
      return prev.slice(0, -1);
    });
  };

  const resetAll = () => {
    setCounts({ Rows: 0, Stitches: 0, Repeats: 0 });
    setHistory([]);
  };

  const handlePhotoAdd = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files) return;
    const urls = Array.from(files).map((f) => URL.createObjectURL(f));
    setPhotos((prev) => [...prev, ...urls]);
  };

  return (
    <div className="flex flex-col gap-4">
      {/* ── Counters Card ── */}
      <div className="c bg-lilac p-4 flex flex-col gap-3">
        <div className="flex items-center justify-between">
          <h3 className="font-display font-bold text-lg text-ink">Counters</h3>
          <span className="tag bg-card text-[11px] px-2 py-0">Session only</span>
        </div>

        <div className="flex flex-col gap-2">
          {(['Rows', 'Stitches', 'Repeats'] as CounterKey[]).map((key) => (
            <div key={key} className="flex items-center gap-2">
              <b className="flex-1 font-display text-sm text-ink">{key}</b>
              <button
                type="button"
                onClick={() => adjust(key, -1)}
                aria-label={`Minus one ${key}`}
                className="tb px-3.5 py-0 min-h-[38px] bg-card"
              >
                -
              </button>
              <span
                ref={(el) => {
                  valueRefs.current[key] = el;
                }}
                className="font-display font-bold text-2xl min-w-[40px] text-center text-ink"
              >
                {counts[key]}
              </span>
              <button
                type="button"
                onClick={() => adjust(key, 1)}
                aria-label={`Plus one ${key}`}
                className="tb px-3.5 py-0 min-h-[38px] bg-sage"
              >
                +
              </button>
            </div>
          ))}
        </div>

        <div className="flex gap-2 flex-wrap pt-1">
          <button
            type="button"
            onClick={undo}
            disabled={history.length === 0}
            className="tb text-xs px-3 py-1 min-h-[36px] bg-card disabled:opacity-40"
          >
            Undo
          </button>
          <button
            type="button"
            onClick={resetAll}
            className="tb text-xs px-3 py-1 min-h-[36px] bg-card"
          >
            Reset all
          </button>
        </div>
      </div>

      {/* ── Notes & Progress Photos Card ── */}
      <div className="c bg-butter p-4 flex flex-col gap-2.5">
        <div className="flex items-center justify-between">
          <h3 className="font-display font-bold text-lg text-ink">My notes</h3>
          <span className="tag bg-card text-[11px] px-2 py-0">Preview</span>
        </div>
        <textarea
          className="in min-h-[90px] text-sm py-2 px-3"
          rows={3}
          aria-label="Notes for this project"
          placeholder="Notes for this project (hook size, tension, yarn dye lot)..."
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
        />
        <label className="tb text-xs cursor-pointer text-center bg-card">
          Add progress photo
          <input
            type="file"
            accept="image/*"
            multiple
            onChange={handlePhotoAdd}
            hidden
          />
        </label>
        {photos.length > 0 && (
          <div className="flex gap-2 flex-wrap pt-1">
            {photos.map((src, i) => (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                key={i}
                src={src}
                alt={`Progress photo ${i + 1}`}
                className="w-16 h-16 object-cover border-3 border-ink rounded-[10px]"
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
