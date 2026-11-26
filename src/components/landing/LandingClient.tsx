'use client';

import React, { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { Draggable } from 'gsap/Draggable';
import type { Project } from '@/lib/catalogue/types';
import { getCategoryLabel, getDifficultyLabel } from '@/lib/catalogue/categories';

interface LandingClientProps {
  projects: Project[];
  navSlot: React.ReactNode;
}

const DEMO_STEPS = [
  {
    t: '0:00',
    p: 0,
    l: 'Gather yarn and hook',
    a: 'Intro: pick yarn and a hook that suit each other, then we begin.',
  },
  {
    t: '1:15',
    p: 25,
    l: 'R1: 6 sc in magic ring (6)',
    a: 'Magic ring: a loop you can pull tight so the centre has no hole.',
  },
  {
    t: '3:40',
    p: 55,
    l: 'R2: inc in each st (12)',
    a: 'Here you work two stitches into each one. Count twelve before moving on.',
  },
  {
    t: '4:32',
    p: 80,
    l: 'R3: [sc, inc] x6 (18)',
    a: 'An increase adds width, so the circle lies flat instead of curling.',
  },
];

const PASTEL_BGS = ['bg-pink', 'bg-sage', 'bg-lilac', 'bg-butter'];

export default function LandingClient({ projects, navSlot }: LandingClientProps) {
  const rootRef = useRef<HTMLDivElement>(null);

  // Hero interactive demo state
  const [demoMode, setDemoMode] = useState<'v' | 'p' | 's'>('v');
  const [stepIdx, setStepIdx] = useState(0);
  const [typedAnswer, setTypedAnswer] = useState(DEMO_STEPS[0].a);

  const selectStep = (idx: number) => {
    setStepIdx(idx);
    if (
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    ) {
      setTypedAnswer(DEMO_STEPS[idx].a);
    }
  };

  // Discover preview filter state
  const [catFilter, setCatFilter] = useState('all');

  // Dropzone demo state
  const [dropFileName, setDropFileName] = useState('Click or drop an image');
  const [dropProgress, setDropProgress] = useState(0);
  const [dropMessage, setDropMessage] = useState('Demo only: nothing is uploaded');

  // Typewriter effect for tutor answer
  useEffect(() => {
    const targetText = DEMO_STEPS[stepIdx].a;
    const reduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (reduced) {
      return;
    }

    const obj = { n: 0 };
    const tween = gsap.to(obj, {
      n: targetText.length,
      duration: targetText.length * 0.018,
      ease: 'none',
      onUpdate: () => {
        setTypedAnswer(targetText.slice(0, Math.round(obj.n)));
      },
    });

    return () => {
      tween.kill();
    };
  }, [stepIdx]);

  // GSAP Entrance, Draggable, Marquee, ScrollTrigger, Tilt
  useEffect(() => {
    if (typeof window === 'undefined') return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    gsap.registerPlugin(ScrollTrigger, Draggable);

    const ctx = gsap.context(() => {
      // Hero timeline
      const tl = gsap.timeline({ defaults: { ease: 'power4.out' } });
      tl.from('#eyebrow', { scale: 0, rotate: -12, duration: 0.5, ease: 'back.out(2)' })
        .from('.w', { yPercent: 120, duration: 0.8, stagger: 0.12 }, '-=0.2')
        .from('#sub, #cta', { y: 30, opacity: 0, duration: 0.6, stagger: 0.1 }, '-=0.4')
        .from('#play', { x: 80, rotate: 4, opacity: 0, duration: 0.9 }, '-=0.8');

      // Yarn balls
      gsap.from('.yarn', {
        scale: 0,
        duration: 0.7,
        ease: 'elastic.out(1, 0.5)',
        delay: 0.9,
        stagger: 0.15,
      });
      gsap.to('.yarn', {
        y: '-=14',
        rotate: 10,
        duration: 2.4,
        ease: 'sine.inOut',
        yoyo: true,
        repeat: -1,
        stagger: 0.6,
      });

      Draggable.create('.yarn', {
        bounds: '#hero',
        onPress: function () {
          gsap.to(this.target, { scale: 1.15, duration: 0.2 });
        },
        onRelease: function () {
          gsap.to(this.target, { scale: 1, duration: 0.6, ease: 'elastic.out(1, 0.4)' });
        },
      });

      // Marquee
      const mq = gsap.to('#mqi', {
        xPercent: -50,
        ease: 'none',
        duration: 18,
        repeat: -1,
      });
      ScrollTrigger.create({
        onUpdate: (s) => {
          const v = Math.min(Math.abs(s.getVelocity()) / 400, 6);
          gsap.to(mq, { timeScale: 1 + v, duration: 0.2, overwrite: true });
          gsap.to(mq, { timeScale: 1, duration: 1, delay: 0.2 });
          gsap.to('.mq', { skewX: -s.getVelocity() / 600, duration: 0.3, overwrite: 'auto' });
        },
      });

      // Scroll reveals
      gsap.utils.toArray<HTMLElement>('.rv').forEach((el) => {
        gsap.from(el, {
          y: 40,
          opacity: 0,
          rotate: -1.5,
          duration: 0.65,
          ease: 'back.out(1.4)',
          scrollTrigger: {
            trigger: el,
            start: 'top 90%',
            once: true,
          },
        });
      });

      // Spinning badge & wobble
      gsap.to('.spinb', {
        rotation: 360,
        duration: 14,
        ease: 'none',
        repeat: -1,
        transformOrigin: '50% 50%',
      });
      gsap.to('.wob', {
        rotation: 6,
        y: -6,
        duration: 1.6,
        ease: 'sine.inOut',
        yoyo: true,
        repeat: -1,
      });
      gsap.fromTo(
        '.bar b',
        { width: '20%' },
        { width: '85%', duration: 3, ease: 'sine.inOut', yoyo: true, repeat: -1 }
      );
    }, rootRef);

    return () => {
      ctx.revert();
    };
  }, []);

  const currentStep = DEMO_STEPS[stepIdx];

  // Filter real projects for the landing preview grid
  const filteredProjects = projects
    .filter((p) => catFilter === 'all' || p.category === catFilter)
    .slice(0, 4);

  const handleDropFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setDropFileName(file.name);
    setDropMessage('Demo only: nothing is uploaded');
    setDropProgress(15);

    const obj = { p: 15 };
    gsap.to(obj, {
      p: 100,
      duration: 1.4,
      ease: 'power2.inOut',
      onUpdate: () => setDropProgress(Math.round(obj.p)),
      onComplete: () =>
        setDropMessage('Demo analysis finished. Real AI is not connected yet.'),
    });
  };

  return (
    <div ref={rootRef} className="min-h-screen flex flex-col">
      {/* ── Top Navbar + Hero ── */}
      <div className="wrap pb-0">
        {navSlot}

        <header
          id="hero"
          className="relative grid grid-cols-1 lg:grid-cols-[1.05fr_1fr] gap-11 items-center py-14 lg:py-16"
        >
          {/* Draggable Yarn Balls */}
          <button
            type="button"
            className="yarn hidden md:flex absolute right-[6%] top-7 w-[84px] h-[84px] border-3 border-ink rounded-full bg-pink items-center justify-center font-display font-bold text-[11px] text-ink cursor-grab z-5 select-none shadow-[3px_3px_0_#2A2528]"
            aria-label="Draggable yarn ball"
          >
            drag me
          </button>
          <button
            type="button"
            className="yarn hidden md:flex absolute left-[42%] bottom-5 w-[60px] h-[60px] border-3 border-ink rounded-full bg-butter items-center justify-center font-display font-bold text-[11px] text-ink cursor-grab z-5 select-none shadow-[3px_3px_0_#2A2528]"
            aria-label="Draggable yarn ball"
          >
            grab
          </button>

          {/* Left Column */}
          <div className="flex flex-col gap-6">
            <span id="eyebrow" className="tag bg-butter self-start text-sm">
              Crochet, but connected
            </span>

            <h1 className="font-display font-bold text-[clamp(44px,7vw,76px)] leading-none text-ink">
              <span className="inline-block overflow-hidden align-bottom pb-1.5">
                <span className="w inline-block">Watch&nbsp;it.</span>
              </span>{' '}
              <span className="inline-block overflow-hidden align-bottom pb-1.5">
                <span className="w inline-block">Read&nbsp;it.</span>
              </span>{' '}
              <span className="w inline-block bg-sage text-ink border-3 border-ink rounded-[14px] px-3 shadow-[5px_5px_0_#2A2528] -rotate-2">
                Ask it.
              </span>
            </h1>

            <p id="sub" className="text-lg sm:text-xl max-w-[500px] text-ink/90 leading-relaxed">
              One workspace where the tutorial video, the written pattern and an AI tutor all know which stitch you are on. Try the demo on the right.
            </p>

            <div id="cta" className="flex gap-4 flex-wrap">
              <Link
                href="/signup"
                className="bt bg-sage text-lg px-8 py-4"
              >
                Start for free
              </Link>
              <a
                href="#play"
                className="bt bg-card text-lg px-7 py-4"
              >
                Play with the demo
              </a>
            </div>
          </div>

          {/* Right Column: Interactive Demo Card */}
          <div
            id="play"
            className="c bg-card p-5 relative flex flex-col gap-3"
          >
            <span className="tag wob bg-pink absolute -right-2 -top-5 z-10 text-xs sm:text-sm">
              Beginner friendly!
            </span>

            {/* Mode Switcher */}
            <div className="flex gap-2.5 flex-wrap" role="tablist">
              {[
                ['v', 'Video'],
                ['p', 'Pattern'],
                ['s', 'Step by step'],
              ].map(([key, label]) => (
                <button
                  key={key}
                  type="button"
                  role="tab"
                  aria-selected={demoMode === key}
                  onClick={() => setDemoMode(key as 'v' | 'p' | 's')}
                  className={`tb text-sm ${demoMode === key ? 'on bg-butter' : 'bg-card'}`}
                >
                  {label}
                </button>
              ))}
            </div>

            {/* Active Panel */}
            <div className="min-h-[210px] relative">
              {demoMode === 'v' && (
                <div>
                  <div className="c bg-lilac shadow-[4px_4px_0_#2A2528] h-[150px] flex items-center justify-center relative">
                    <svg width="44" height="44" viewBox="0 0 24 24" aria-hidden="true">
                      <path d="M8 5v14l11-7z" fill="#2A2528" />
                    </svg>
                    <span className="tag bg-card text-xs absolute left-2.5 bottom-2.5">
                      Sample video, not real
                    </span>
                  </div>
                  <div className="pl my-3">
                    <b style={{ width: `${currentStep.p}%` }} />
                  </div>
                  <div className="flex gap-2 flex-wrap">
                    {DEMO_STEPS.map((st, idx) => (
                      <button
                        key={st.t}
                        type="button"
                        onClick={() => selectStep(idx)}
                        className={`tb text-xs px-3 py-1 min-h-[38px] ${
                          stepIdx === idx ? 'on bg-butter' : 'bg-card'
                        }`}
                      >
                        {st.t}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {demoMode === 'p' && (
                <div className="flex flex-col gap-1.5">
                  {DEMO_STEPS.map((st, idx) => (
                    <button
                      key={st.t}
                      type="button"
                      onClick={() => selectStep(idx)}
                      className={`block w-full text-left border-3 rounded-[10px] px-3 py-2 text-sm font-medium cursor-pointer transition-colors ${
                        stepIdx === idx
                          ? 'border-ink bg-sage'
                          : 'border-transparent hover:bg-butter'
                      }`}
                    >
                      <b className="mr-2">{st.t}</b> {st.l}
                    </button>
                  ))}
                </div>
              )}

              {demoMode === 's' && (
                <div>
                  <div className="c bg-butter shadow-[4px_4px_0_#2A2528] p-4 min-h-[120px]">
                    <span className="tag bg-card text-xs">
                      Step {stepIdx + 1} of {DEMO_STEPS.length}
                    </span>
                    <h3 className="font-display font-bold text-xl text-ink mt-2.5">
                      {currentStep.l}
                    </h3>
                  </div>
                  <div className="flex gap-2.5 mt-3">
                    <button
                      type="button"
                      onClick={() => selectStep(Math.max(0, stepIdx - 1))}
                      disabled={stepIdx === 0}
                      className="bt bg-card px-4 py-2 text-sm min-h-[42px] disabled:opacity-40"
                    >
                      Back
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        selectStep(Math.min(DEMO_STEPS.length - 1, stepIdx + 1))
                      }
                      disabled={stepIdx === DEMO_STEPS.length - 1}
                      className="bt bg-sage px-4 py-2 text-sm min-h-[42px] flex-1 disabled:opacity-40"
                    >
                      Done, next step
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* Tutor Preview Box */}
            <div className="c bg-sage shadow-[4px_4px_0_#2A2528] p-3.5">
              <p className="font-display font-bold text-xs tracking-wide text-ink/80 mb-1">
                TUTOR · sample answers, AI not connected yet
              </p>
              <p className="text-sm font-medium text-ink min-h-[42px]">
                {typedAnswer}
              </p>
            </div>
          </div>
        </header>
      </div>

      {/* ── Marquee Ribbon ── */}
      <div className="mq" aria-hidden="true">
        <div id="mqi">
          <span>VIDEO</span>
          <span>*</span>
          <span>PATTERN</span>
          <span>*</span>
          <span>AI TUTOR</span>
          <span>*</span>
          <span>TIMESTAMPS</span>
          <span>*</span>
          <span>VIDEO</span>
          <span>*</span>
          <span>PATTERN</span>
          <span>*</span>
          <span>AI TUTOR</span>
          <span>*</span>
          <span>TIMESTAMPS</span>
          <span>*</span>
        </div>
      </div>

      {/* ── Main Landing Sections ── */}
      <main className="wrap flex flex-col gap-20">
        {/* 1. Three Modes */}
        <section id="modes">
          <div className="flex justify-between items-center gap-5 mb-7 flex-wrap">
            <h2 className="rv font-display font-bold text-[clamp(32px,5vw,50px)] leading-tight text-ink">
              Three modes. Zero tab hopping.
            </h2>
            <svg
              className="spinb shrink-0 hidden sm:block"
              width="120"
              height="120"
              viewBox="0 0 120 120"
              aria-hidden="true"
            >
              <defs>
                <path
                  id="cp"
                  d="M60 60m-44 0a44 44 0 1 1 88 0a44 44 0 1 1-88 0"
                />
              </defs>
              <circle
                cx="60"
                cy="60"
                r="57"
                fill="#F7C4D0"
                stroke="#2A2528"
                strokeWidth="3"
              />
              <text
                fontFamily="Space Grotesk"
                fontWeight="700"
                fontSize="13"
                fill="#2A2528"
              >
                <textPath href="#cp">SWITCH ANYTIME * KEEP YOUR PLACE * </textPath>
              </text>
            </svg>
          </div>

          <div className="g3">
            <div className="c rv bg-lilac p-7 flex flex-col gap-2.5">
              <span className="font-display font-bold text-5xl">01</span>
              <h3 className="text-2xl font-display font-bold">Video</h3>
              <p className="text-base text-ink/85">
                Tutorials play inside LOOP. Tap a timestamp and jump right to the stitch.
              </p>
            </div>
            <div className="c rv bg-butter p-7 flex flex-col gap-2.5">
              <span className="font-display font-bold text-5xl">02</span>
              <h3 className="text-2xl font-display font-bold">Pattern</h3>
              <p className="text-base text-ink/85">
                Rounds, counts and abbreviations. Switch between US and UK terms anytime.
              </p>
            </div>
            <div className="c rv bg-sage p-7 flex flex-col gap-2.5">
              <span className="font-display font-bold text-5xl">03</span>
              <h3 className="text-2xl font-display font-bold">Step by step</h3>
              <p className="text-base text-ink/85">
                One clear instruction at a time with a progress bar and stitch counters.
              </p>
            </div>
          </div>
        </section>

        {/* 2. Discover Real Projects */}
        <section id="discover">
          <div className="flex justify-between items-end flex-wrap gap-3 mb-5">
            <h2 className="rv font-display font-bold text-[clamp(32px,5vw,50px)] leading-tight text-ink">
              Find your next project
            </h2>
            <Link href="/explore" className="tag bg-sage text-xs hover:bg-sage/80">
              Explore all {projects.length > 0 ? `${projects.length}+` : ''} patterns →
            </Link>
          </div>

          <div className="flex gap-2.5 flex-wrap mb-6">
            {[
              ['all', 'All', 'bg-card'],
              ['flowers', 'Flowers', 'bg-pink'],
              ['keychains', 'Keychains', 'bg-butter'],
              ['bags', 'Bags', 'bg-lilac'],
              ['amigurumi', 'Amigurumi', 'bg-sage'],
              ['home-decor', 'Home decor', 'bg-butter'],
            ].map(([val, label, bg]) => (
              <button
                key={val}
                type="button"
                onClick={() => setCatFilter(val)}
                className={`tb text-sm ${catFilter === val ? 'on bg-butter' : bg}`}
              >
                {label}
              </button>
            ))}
          </div>

          <div className="g4">
            {filteredProjects.length > 0 ? (
              filteredProjects.map((project, idx) => (
                <Link
                  key={project.id}
                  href={`/projects/${project.slug}`}
                  className="c bg-card overflow-hidden flex flex-col hover:-translate-y-1.5 hover:shadow-[11px_11px_0_#2A2528] transition-all"
                >
                  <div
                    className={`h-[130px] border-b-3 border-ink ${
                      PASTEL_BGS[idx % PASTEL_BGS.length]
                    } flex items-center justify-center`}
                  >
                    <svg viewBox="0 0 120 120" width="90" height="90" aria-hidden="true">
                      <g stroke="#2A2528" strokeWidth="3" fill="#FFFDF6">
                        <circle cx="60" cy="60" r="28" />
                        <circle cx="60" cy="60" r="10" fill="#FBE9A0" />
                      </g>
                    </svg>
                  </div>
                  <div className="p-3.5 flex flex-col gap-1.5 flex-1">
                    <h3 className="font-display font-bold text-lg text-ink line-clamp-1">
                      {project.title}
                    </h3>
                    <p className="text-sm text-ink/75">
                      {getDifficultyLabel(project.difficulty)}
                      {project.estimated_minutes ? `, ~${project.estimated_minutes}m` : ''}
                    </p>
                    <span className="tag bg-sage text-xs self-start mt-auto">
                      {getCategoryLabel(project.category)}
                    </span>
                  </div>
                </Link>
              ))
            ) : (
              <div className="c bg-card p-6 col-span-full text-center">
                <p className="font-medium text-ink/80">
                  No matching projects in this category yet.{' '}
                  <Link href="/explore" className="underline font-bold">
                    Browse all projects
                  </Link>
                </p>
              </div>
            )}
          </div>
        </section>

        {/* 3. AI Tutor Showcase */}
        <section className="sp">
          <div className="c rv bg-lilac p-6 flex flex-col gap-3.5">
            <div className="flex justify-between gap-2.5 flex-wrap">
              <span className="tag bg-card text-xs">Round 3 of 8</span>
              <span className="tag bg-butter text-xs">At 4:32</span>
            </div>
            <div className="h-4 border-3 border-ink rounded-full bg-card overflow-hidden bar">
              <b className="block h-full bg-sage" />
            </div>
            <div className="c bg-card px-4 py-3 shadow-[4px_4px_0_#2A2528] self-end max-w-[85%]">
              <p className="font-bold text-sm">What does inc mean?</p>
            </div>
            <div className="c bg-sage px-4 py-3 shadow-[4px_4px_0_#2A2528] max-w-[90%]">
              <p className="text-sm">
                Increase: two stitches into one. It is what you are doing right now in the video.
              </p>
            </div>
            <div className="c bg-card px-4 py-3.5 shadow-[4px_4px_0_#2A2528] self-start flex gap-1.5">
              <span className="dt" />
              <span className="dt" />
              <span className="dt" />
            </div>
          </div>

          <div className="flex flex-col gap-4">
            <span className="tag bg-butter self-start text-xs">AI tutor · Preview</span>
            <h2 className="rv font-display font-bold text-[clamp(32px,5vw,48px)] leading-tight text-ink">
              A tutor that knows where you are.
            </h2>
            <div className="c bg-card px-4 py-3 shadow-[4px_4px_0_#2A2528]">
              <p className="font-bold">Knows your video timestamp</p>
            </div>
            <div className="c bg-card px-4 py-3 shadow-[4px_4px_0_#2A2528]">
              <p className="font-bold">Reads the pattern line you picked</p>
            </div>
            <div className="c bg-card px-4 py-3 shadow-[4px_4px_0_#2A2528]">
              <p className="font-bold">Says so when it is unsure</p>
            </div>
          </div>
        </section>

        {/* 4. Make This Demo */}
        <section id="make" className="sp">
          <div className="flex flex-col gap-4">
            <span className="tag bg-pink self-start text-xs">I want to make this</span>
            <h2 className="font-display font-bold text-[clamp(32px,5vw,48px)] leading-tight text-ink">
              Spotted something cute? Upload it.
            </h2>
            <p className="text-base text-ink/85">
              LOOP proposes a pattern and finds tutorials. It is a proposal, not a promise.
            </p>
          </div>

          <label className="flex flex-col items-center justify-center gap-3 min-h-[240px] border-3 border-dashed border-ink rounded-[18px] bg-pink text-ink cursor-pointer text-center p-6 shadow-[7px_7px_0_#2A2528]">
            <input
              type="file"
              accept="image/*"
              onChange={handleDropFile}
              hidden
            />
            <svg
              width="44"
              height="44"
              viewBox="0 0 24 24"
              fill="none"
              stroke="#2A2528"
              strokeWidth="2.4"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M12 16V5m0 0l-4 4m4-4l4 4M5 19h14" />
            </svg>
            <span className="font-display font-bold text-xl">{dropFileName}</span>
            <div className="pl w-3/4">
              <b style={{ width: `${dropProgress}%` }} />
            </div>
            <span className="text-xs font-medium">{dropMessage}</span>
          </label>
        </section>

        {/* 5. How it works */}
        <section id="how">
          <h2 className="rv font-display font-bold text-[clamp(32px,5vw,48px)] leading-tight text-ink mb-7">
            How it works
          </h2>
          <div className="g3">
            <div className="c bg-card p-7 flex flex-col gap-2.5">
              <span className="tag bg-sage self-start text-xs">Step 1</span>
              <h3 className="font-display font-bold text-2xl">Take the quiz</h3>
              <p className="text-base text-ink/80">
                One question per screen. Quick and fun.
              </p>
            </div>
            <div className="c bg-card p-7 flex flex-col gap-2.5">
              <span className="tag bg-pink self-start text-xs">Step 2</span>
              <h3 className="font-display font-bold text-2xl">Pick a project</h3>
              <p className="text-base text-ink/80">
                Recommendations matched to your level.
              </p>
            </div>
            <div className="c bg-card p-7 flex flex-col gap-2.5">
              <span className="tag bg-butter self-start text-xs">Step 3</span>
              <h3 className="font-display font-bold text-2xl">Stitch along</h3>
              <p className="text-base text-ink/80">
                Everything stays in sync as you work.
              </p>
            </div>
          </div>
        </section>

        {/* 6. Bottom CTA */}
        <section className="c rv bg-lilac p-12 text-center flex flex-col gap-4 items-center">
          <h2 className="font-display font-bold text-[clamp(30px,5vw,46px)] leading-tight text-ink">
            Make your first loop today.
          </h2>
          <p className="text-base sm:text-lg text-ink/85">
            Free to start. Beginners very welcome.
          </p>
          <Link href="/signup" className="bt bg-butter text-lg px-9 py-4 mt-2">
            Create my account
          </Link>
        </section>

        {/* 7. Footer */}
        <footer className="flex justify-between flex-wrap gap-3 pb-10 font-bold text-ink">
          <span className="font-display text-2xl">LOOP</span>
          <span>Made with yarn and curiosity</span>
        </footer>
      </main>
    </div>
  );
}
