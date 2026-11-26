'use client';

import React, { useState } from 'react';
import {
  INITIAL_MOCK_HOOKS,
  INITIAL_MOCK_STASH,
  MOCK_YARN_COLORS,
  MOCK_YARN_WEIGHTS,
  type MockYarnItem,
} from '@/lib/mock/stash';

export default function StashPage() {
  const [yarns, setYarns] = useState<MockYarnItem[]>(INITIAL_MOCK_STASH);
  const [hooks, setHooks] = useState<string[]>(INITIAL_MOCK_HOOKS);

  const [yarnName, setYarnName] = useState('');
  const [yardage, setYardage] = useState('');
  const [selectedColor, setSelectedColor] = useState(MOCK_YARN_COLORS[0]);
  const [selectedWeight, setSelectedWeight] = useState('Worsted');
  const [newHook, setNewHook] = useState('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const totalYards = yarns.reduce((sum, y) => sum + y.yardage, 0);

  const addYarn = (e: React.FormEvent) => {
    e.preventDefault();
    if (!yarnName.trim()) {
      setErrorMsg('Enter a yarn name first.');
      return;
    }
    setErrorMsg(null);
    setYarns((prev) => [
      ...prev,
      {
        id: `y-${Date.now()}`,
        name: yarnName.trim(),
        color: selectedColor,
        weight: selectedWeight,
        yardage: Number(yardage) || 0,
      },
    ]);
    setYarnName('');
    setYardage('');
  };

  const addHook = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newHook.trim()) return;
    setHooks((prev) => [...prev, newHook.trim()]);
    setNewHook('');
  };

  return (
    <div className="w-full flex flex-col gap-6 pb-12">
      <div className="flex flex-col gap-2">
        <div className="flex items-center gap-2">
          <span className="tag bg-butter text-xs">Preview</span>
          <span className="tag bg-pink text-xs">Yarn and hooks</span>
        </div>
        <h1 className="font-display font-bold text-3xl sm:text-5xl text-ink leading-tight">
          Stash and tools
        </h1>
      </div>

      {/* Summary Tiles */}
      <div className="g3">
        <div className="c bg-pink p-5 text-center">
          <div className="font-display font-bold text-4xl">{yarns.length}</div>
          <p className="text-sm font-medium">Yarns</p>
        </div>
        <div className="c bg-butter p-5 text-center">
          <div className="font-display font-bold text-4xl">{totalYards}</div>
          <p className="text-sm font-medium">Total yards</p>
        </div>
        <div className="c bg-sage p-5 text-center">
          <div className="font-display font-bold text-4xl">{hooks.length}</div>
          <p className="text-sm font-medium">Hooks</p>
        </div>
      </div>

      {/* Add Yarn & Hooks Forms */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
        <form onSubmit={addYarn} className="c bg-lilac p-5 flex flex-col gap-3">
          <h2 className="font-display font-bold text-2xl">Add yarn</h2>
          <div>
            <label htmlFor="yn" className="font-display font-bold text-sm block mb-1">
              Name
            </label>
            <input
              id="yn"
              value={yarnName}
              onChange={(e) => setYarnName(e.target.value)}
              placeholder="e.g. Rose cotton"
              className="in"
            />
          </div>
          <div>
            <label htmlFor="yy" className="font-display font-bold text-sm block mb-1">
              Yardage
            </label>
            <input
              id="yy"
              type="number"
              min="0"
              value={yardage}
              onChange={(e) => setYardage(e.target.value)}
              placeholder="200"
              className="in"
            />
          </div>

          <p className="font-display font-bold text-sm">Colour</p>
          <div className="flex gap-2 flex-wrap">
            {MOCK_YARN_COLORS.map((col) => (
              <button
                key={col}
                type="button"
                onClick={() => setSelectedColor(col)}
                aria-label={`Colour ${col}`}
                className={`tb w-11 px-0 ${selectedColor === col ? 'on' : ''}`}
                style={{ backgroundColor: col }}
              />
            ))}
          </div>

          <p className="font-display font-bold text-sm">Weight</p>
          <div className="flex gap-2 flex-wrap">
            {MOCK_YARN_WEIGHTS.map((w) => (
              <button
                key={w}
                type="button"
                onClick={() => setSelectedWeight(w)}
                className={`tb text-xs px-3.5 py-1.5 min-h-[38px] ${
                  selectedWeight === w ? 'on bg-butter' : 'bg-card'
                }`}
              >
                {w}
              </button>
            ))}
          </div>

          {errorMsg && <span className="tag bg-pink text-xs self-start">{errorMsg}</span>}

          <button type="submit" className="bt bg-sage mt-1">
            Add to stash
          </button>
        </form>

        <form onSubmit={addHook} className="c bg-butter p-5 flex flex-col gap-4">
          <h2 className="font-display font-bold text-2xl">Hooks</h2>
          <div className="flex gap-2 flex-wrap">
            {hooks.length > 0 ? (
              hooks.map((h, i) => (
                <span key={`${h}-${i}`} className="tag bg-card text-sm flex items-center gap-2">
                  {h}
                  <button
                    type="button"
                    onClick={() => setHooks((prev) => prev.filter((_, idx) => idx !== i))}
                    aria-label={`Remove ${h}`}
                    className="font-bold cursor-pointer hover:text-pink"
                  >
                    ✕
                  </button>
                </span>
              ))
            ) : (
              <p className="text-sm text-ink/75">No hooks yet.</p>
            )}
          </div>

          <div className="flex gap-2">
            <input
              value={newHook}
              onChange={(e) => setNewHook(e.target.value)}
              placeholder="e.g. 5 mm"
              aria-label="New hook size"
              className="in flex-1"
            />
            <button type="submit" className="bt bg-sage px-5">
              Add
            </button>
          </div>
        </form>
      </div>

      {/* My Yarn List */}
      <h2 className="font-display font-bold text-2xl sm:text-3xl text-ink mt-2">
        My yarn
      </h2>
      <div className="g3">
        {yarns.length > 0 ? (
          yarns.map((y) => (
            <div
              key={y.id}
              className="c bg-card p-4 flex gap-3 items-center"
            >
              <div
                className="w-12 h-12 rounded-[10px] border-3 border-ink shadow-[3px_3px_0_#2A2528] shrink-0"
                style={{ backgroundColor: y.color }}
              />
              <div className="flex-1 min-w-0">
                <b className="font-display text-base block truncate">{y.name}</b>
                <p className="text-xs text-ink/75">
                  {y.weight}, {y.yardage} yd
                </p>
              </div>
              <button
                type="button"
                onClick={() => setYarns((prev) => prev.filter((item) => item.id !== y.id))}
                className="tb text-xs px-3 py-1 min-h-[36px]"
              >
                Remove
              </button>
            </div>
          ))
        ) : (
          <div className="c bg-card p-6 col-span-full text-center">
            <h3 className="font-display font-bold text-xl">Your stash is empty</h3>
            <p className="text-sm text-ink/75">Add a yarn above to start tracking.</p>
          </div>
        )}
      </div>
    </div>
  );
}
