'use client';

import React, { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import type { CounterName } from '@/lib/firebase/types';
import {
  getProjectWorkspaceStateAction,
  resetProjectCountersAction,
  saveProjectCounterAction,
  saveProjectNotesAction,
} from '@/app/projects/workspace-actions';

type CounterKey = 'Rows' | 'Stitches' | 'Repeats';

const KEY_TO_NAME: Record<CounterKey, CounterName> = {
  Rows: 'rows',
  Stitches: 'stitches',
  Repeats: 'repeats',
};

interface UploadedPhoto {
  id: string;
  signed_url: string;
}

interface WorkspaceCountersProps {
  projectId?: string;
}

export default function WorkspaceCounters({ projectId }: WorkspaceCountersProps) {
  const [counts, setCounts] = useState<Record<CounterKey, number>>({
    Rows: 0,
    Stitches: 0,
    Repeats: 0,
  });
  const [history, setHistory] = useState<Array<[CounterKey, number]>>([]);
  const [notes, setNotes] = useState('');
  const [photos, setPhotos] = useState<UploadedPhoto[]>([]);
  const [authenticated, setAuthenticated] = useState(false);
  const [syncLabel, setSyncLabel] = useState<string>('Session only');
  const [notesStatus, setNotesStatus] = useState<string | null>(null);
  const [photoError, setPhotoError] = useState<string | null>(null);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);

  const valueRefs = useRef<Record<CounterKey, HTMLSpanElement | null>>({
    Rows: null,
    Stitches: null,
    Repeats: null,
  });

  const counterTimers = useRef<Partial<Record<CounterKey, ReturnType<typeof setTimeout>>>>({});
  const notesTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    if (!projectId) return;
    let cancelled = false;

    (async () => {
      const state = await getProjectWorkspaceStateAction(projectId);
      if (cancelled) return;

      setAuthenticated(state.authenticated);
      if (state.authenticated) {
        setSyncLabel('Synced');
        setCounts({
          Rows: state.counters.rows,
          Stitches: state.counters.stitches,
          Repeats: state.counters.repeats,
        });
        setNotes(state.notes);

        try {
          const res = await fetch(
            `/api/projects/${encodeURIComponent(projectId)}/photos`,
            { cache: 'no-store' }
          );
          if (res.ok && !cancelled) {
            const data = (await res.json()) as { photos?: UploadedPhoto[] };
            if (Array.isArray(data.photos)) {
              setPhotos(data.photos.filter((p) => Boolean(p.signed_url)));
            }
          }
        } catch {
          // Non-fatal: photos stay empty if unavailable
        }
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [projectId]);

  const scheduleCounterSave = (key: CounterKey, nextValue: number) => {
    if (!authenticated || !projectId) return;
    const existing = counterTimers.current[key];
    if (existing) clearTimeout(existing);

    counterTimers.current[key] = setTimeout(() => {
      void saveProjectCounterAction({
        projectId,
        name: KEY_TO_NAME[key],
        value: nextValue,
      });
    }, 350);
  };

  const adjust = (key: CounterKey, delta: number) => {
    const nextVal = counts[key] + delta;
    if (nextVal < 0) return;

    setCounts((prev) => ({ ...prev, [key]: nextVal }));
    setHistory((prev) => [...prev, [key, delta]]);
    scheduleCounterSave(key, nextVal);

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
  };

  const undo = () => {
    if (history.length === 0) return;
    const last = history[history.length - 1];
    const [key, delta] = last;
    const nextVal = Math.max(0, counts[key] - delta);

    setCounts((c) => ({ ...c, [key]: nextVal }));
    setHistory((prev) => prev.slice(0, -1));
    scheduleCounterSave(key, nextVal);
  };

  const resetAll = () => {
    setCounts({ Rows: 0, Stitches: 0, Repeats: 0 });
    setHistory([]);
    if (authenticated && projectId) {
      void resetProjectCountersAction(projectId);
    }
  };

  const handleNotesChange = (value: string) => {
    setNotes(value);
    if (!authenticated || !projectId) return;

    setNotesStatus('Saving...');
    if (notesTimer.current) clearTimeout(notesTimer.current);
    notesTimer.current = setTimeout(async () => {
      const res = await saveProjectNotesAction({ projectId, notes: value });
      setNotesStatus(res.success ? 'Saved' : 'Save failed');
      setTimeout(() => setNotesStatus(null), 1800);
    }, 600);
  };

  const handlePhotoAdd = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;
    setPhotoError(null);

    if (!authenticated || !projectId) {
      setPhotoError('Sign in to upload and save progress photos.');
      e.target.value = '';
      return;
    }

    setUploadingPhoto(true);
    try {
      for (const file of Array.from(files)) {
        const formData = new FormData();
        formData.append('file', file);
        const res = await fetch(
          `/api/projects/${encodeURIComponent(projectId)}/photos`,
          {
            method: 'POST',
            body: formData,
          }
        );
        const data = (await res.json()) as { photo?: UploadedPhoto; error?: string };
        if (!res.ok || !data.photo) {
          setPhotoError(data.error || 'Could not upload progress photo.');
          break;
        }
        setPhotos((prev) => [data.photo!, ...prev]);
      }
    } catch {
      setPhotoError('Failed to upload photo. Please try again.');
    } finally {
      setUploadingPhoto(false);
      e.target.value = '';
    }
  };

  return (
    <div className="flex flex-col gap-4">
      {/* ── Counters Card ── */}
      <div className="c bg-lilac p-4 flex flex-col gap-3">
        <div className="flex items-center justify-between">
          <h3 className="font-display font-bold text-lg text-ink">Counters</h3>
          <span className="tag bg-card text-[11px] px-2 py-0">{syncLabel}</span>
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
          <span className="tag bg-card text-[11px] px-2 py-0">
            {notesStatus || syncLabel}
          </span>
        </div>
        <textarea
          className="in min-h-[90px] text-sm py-2 px-3"
          rows={3}
          aria-label="Notes for this project"
          placeholder="Notes for this project (hook size, tension, yarn dye lot)..."
          value={notes}
          onChange={(e) => handleNotesChange(e.target.value)}
        />
        <label className="tb text-xs cursor-pointer text-center bg-card">
          {uploadingPhoto ? 'Uploading...' : 'Add progress photo'}
          <input
            type="file"
            accept="image/jpeg,image/png,image/webp"
            multiple
            disabled={uploadingPhoto}
            onChange={handlePhotoAdd}
            hidden
          />
        </label>
        {photoError && (
          <p className="text-xs font-medium text-ink bg-pink px-2.5 py-1.5 rounded-[8px] border-2 border-ink">
            {photoError}
          </p>
        )}
        {photos.length > 0 && (
          <div className="flex gap-2 flex-wrap pt-1">
            {photos.map((photo) => (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                key={photo.id}
                src={photo.signed_url}
                alt="Progress photo"
                className="w-16 h-16 object-cover border-3 border-ink rounded-[10px]"
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
