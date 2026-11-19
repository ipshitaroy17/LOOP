# LOOP UI Port Plan: Pastel Neo-Brutalist Design System

**Date:** November 19, 2026  
**Branch:** `feature/ui-port`  
**Goal:** Port the new LOOP UI from `design-reference/loop-landing-gsap.html` and `design-reference/loop-app-gsap.html` into the Next.js application while strictly preserving all existing backend logic, Supabase database schemas, auth flows, and server actions.

---

## 1. Extracted Design System

### 1.1 Color Palette
The design system is **pastel neo-brutalism, light theme only**:
* **Background (`--bg`):** `#FFF4DE` (Warm Cream) with dot pattern: `radial-gradient(#E9DCC0 1.5px, transparent 1.5px) 0 0 / 22px 22px`
* **Dots (`--dot`):** `#E9DCC0`
* **Ink / Text / Borders (`--ink`):** `#2A2528` (Deep Charcoal Ink)
* **Card Surface (`--card`):** `#FFFDF6` (Off-white / Warm Ivory)
* **Pastel Pink (`--pk`):** `#F7C4D0`
* **Pastel Butter (`--bt`):** `#FBE9A0`
* **Pastel Lilac (`--lc`):** `#D9CCF2`
* **Pastel Sage (`--sg`):** `#BDDBB6`
* **Input Focus Background:** `#FFF4C9`

### 1.2 Borders & Outlines
* Standard border across all interactive elements and containers: **`3px solid #2A2528`** (`border-3 border-ink`).
* Badge/icon sub-borders: `2px` or `3px solid #2A2528`.
* Dashed borders (e.g., file upload dropzones, comment dividers): `3px dashed #2A2528`.
* High-contrast accessibility mode: switches borders to `4px solid #2A2528`.

### 1.3 Shadows (Hard Offset, Zero Blur)
* Standard Card (`.c`): `box-shadow: 7px 7px 0 #2A2528;` (`shadow-[7px_7px_0_#2A2528]`)
* Hover Card (`.hv:hover`): `box-shadow: 11px 11px 0 #2A2528;`
* Inset / Small Container Card: `box-shadow: 4px 4px 0 #2A2528;`
* Button (`.bt`): `box-shadow: 5px 5px 0 #2A2528;`
  * Hover (`.bt:hover`): `box-shadow: 8px 8px 0 #2A2528;`
  * Active (`.bt:active`): `box-shadow: 0 0 0 #2A2528; translate(5px, 5px);`
* Chip / Tag (`.tag`): `box-shadow: 3px 3px 0 #2A2528;`
* Tab Button (`.tb`): `box-shadow: 3px 3px 0 #2A2528;`
  * Active Tab (`.tb.on`): `box-shadow: 6px 6px 0 #2A2528; translate(-2px, -2px);`
* Option Tile (`.opt`): Hover: `box-shadow: 10px 10px 0 #2A2528;`
* Input Focus (`.in:focus`): `box-shadow: 5px 5px 0 #2A2528;`

### 1.4 Border Radii
* Containers & Cards (`.c`): `18px` (`rounded-[18px]`)
* Buttons & Inputs (`.bt`, `.in`): `14px` (`rounded-[14px]`)
* Tags, Tabs, Switch, and Progress Track (`.tag`, `.tb`, `.sw`, `.pl`): `999px` (`rounded-full`)
* Icon Tiles (`.dd`): `8px` (`rounded-[8px]`)
* Mobile Drawer: `0 18px 18px 0`

### 1.5 Typography
* **Headings (`h1`, `h2`, `h3`, `.sg`, Logo):** `Space Grotesk` (`next/font/google`, weights 500, 700), `letter-spacing: -0.02em`, `font-bold`.
* **Body Text (`body`, `p`, inputs, buttons):** `DM Sans` (`next/font/google`, weights 500, 700), `leading-relaxed`.
* *Note:* This replaces the previous `Fraunces` (serif) and `Nunito` fonts.

### 1.6 Layout & Spacing
* Shell Grid (screens >= 861px): Two columns: `250px 1fr` with `gap: 32px`.
* Max width: `1200px` (`max-w-[1200px] mx-auto px-6`).
* Responsive Breakpoint: `860px` threshold switches between desktop sticky sidebar and mobile floating bottom tab bar + slide-in drawer.

### 1.7 Motion & Animations (GSAP)
Animations must run strictly inside `'use client'` components and respect `prefers-reduced-motion: reduce`:
* **Hero Entrance:** Timeline staggering eyebrow scale/rotate (`back.out(2)`), headline words revealing from overflow masked containers (`power4.out`), subtitle & CTA translating upward, and interactive preview sliding from right (`x: 80, rotate: 4`).
* **Floating Yarn Balls:** Infinite gentle oscillation `y: '-=14', rotate: 10, duration: 2.4, yoyo: true, repeat: -1`. Draggable with spring release.
* **Marquee Ribbon:** Infinite scroll `xPercent: -50` with scroll-velocity skew and speed acceleration via ScrollTrigger.
* **ScrollTrigger Section Reveals:** Fade up `y: 50, opacity: 0, rotate: -2, ease: 'back.out(1.5)'`.
* **Card 3D Tilt:** Mouse movement relative to center applies 3D `rotationX` and `rotationY` with perspective 700px; snaps back with `elastic.out(1, 0.5)`.
* **Magnetic Button Effect:** Subtle cursor pull on hover.
* **Typewriter Effect:** Animated character slice for AI Coach and Tutor responses.
* **Confetti Burst:** 28 animated particles bursting outward on onboarding completion.
* **Safety Contract:** Initial SSR markup is fully visible. GSAP tweens are cleared on unmount. If GSAP fails or motion is reduced, opacity remains 1 and transform remains none.

---

## 2. Page & Route Mapping

| Reference Page / Section | Next.js Route | Data Source | Implementation Notes |
| :--- | :--- | :--- | :--- |
| **Landing Page** | `src/app/page.tsx` | **Real** Supabase projects | Hero with interactive 3-mode preview card, yarn balls, infinite marquee, modes section, featured projects from DB, "I want to make this" demo, how it works, and CTA. |
| **Login** | `src/app/login/page.tsx` | **Real** Supabase Auth | Centered neo-brutalist card with decorative floating yarn balls, email/password form, real validation, error banners, and disabled "Continue with Google (Coming soon)" button. |
| **Sign Up** | `src/app/signup/page.tsx` | **Real** Supabase Auth | Matches Login card styling; full password confirmation check, real `signUpAction`, and disabled "Continue with Google (Coming soon)" button. |
| **Onboarding** | `src/app/onboarding/page.tsx` | **Real** Supabase Profile | One question per screen with progress bar, Back/Skip buttons, animated selectable options, and confetti celebration screen. Uses real 8 questions from `questions.ts`. |
| **Dashboard** | `src/app/dashboard/page.tsx` | **Real** Supabase DB & Auth | Welcome banner, search input, "Continue where you left off" card, personalized project recommendations grid, and app shell navigation. |
| **Discover** | `src/app/explore/page.tsx` | **Real** 30 Supabase projects | Search input, Category & Difficulty pill filters with count indicator, responsive 3-column project grid with neo-brutalist cards, and functional Save buttons. |
| **My Library** | `src/app/my-projects/page.tsx` | **Real** `user_projects` | Filter tabs for "Planned", "In progress", and "Completed" with project count badges, progress bars, and status advancement buttons. |
| **Workspace** | `src/app/projects/[slug]` & `/tutorials/[tutorialKey]` | **Real** DB & Dev Fixtures | Video / Pattern / Step-by-Step view switcher, YouTube player card, US/UK terminology toggle, clickable steps, interactive Counters widget (Rows/Stitches/Repeats), notes textarea, and embed error preview. |
| **AI Coach** | `src/app/coach/page.tsx` | **Mock** (`src/lib/mock/coach.ts`) | Left context card (active project, step, video time) + right chat window with canned prompt pills, typewriter animation, and visible "Preview" badge. |
| **Make This** | `src/app/make/page.tsx` | **Mock** (`src/lib/mock/make.ts`) | Image upload dropzone, analysis progress bar, proposed pattern output with materials, candidate videos, and visible "Preview" badge. |
| **Stash** | `src/app/stash/page.tsx` | **Mock** (`src/lib/mock/stash.ts`) | Summary stat tiles (Yarns, Yards, Hooks), Add Yarn form with color/weight selectors, yarn list with remove action, and hook manager. |
| **Creators** | `src/app/creators/page.tsx` | **Mock** (`src/lib/mock/creators.ts`) | Featured creator spotlight card, category filters, creator card grid with interactive Follow/Following toggles. |
| **Community** | `src/app/community/page.tsx` | **Mock** (`src/lib/mock/community.ts`) | Post creator (text + photo preview), category chips, feed of cards with Like count toggle and expandable comment drawer with replies. |
| **Seller Tools** | `src/app/sell/page.tsx` | **Mock** (`src/lib/mock/sell.ts`) | Real-time pricing calculator (yarn cost, hours, rate, profit margin) with multi-color breakdown bar, plus Kanban order status board. |
| **Profile** | `src/app/profile/page.tsx` | **Real** Profile + **Mock** Stats | User avatar, display name, email, project status counters, weekly streak tracker, monthly goal ring SVG, showcase grid, and preference tags. |
| **Settings** | `src/app/settings/page.tsx` | **Real** Profile + **Mock** Toggles | Learning preferences (experience level, learning style, stitch terms US/UK), notifications switches, accessibility toggles (reduce motion, strong outlines), and logout action. |
| **404 Not Found** | `src/app/not-found.tsx` | Static UI | Neo-brutalist "404 That loop came undone" screen with animated wobble and back-to-dashboard button. |

---

## 3. Component Inventory: Restyled vs. New

### Restyled Existing Components
1. `src/components/ui/Card.tsx`: Updated to 3px solid ink border, 7px hard shadow, 18px radius, off-white background.
2. `src/components/ui/Chip.tsx`: Updated to 3px border, 3px hard shadow, Space Grotesk font, neo-brutalist palette colors.
3. `src/components/ui/PillButton.tsx`: Updated to `.bt` neo-brutalist button with 3px border, 5px hard shadow, Space Grotesk 700, and reflective hover sheen.
4. `src/components/Logo.tsx`: Space Grotesk bold "LOOP" with rotating lilac yarn circle SVG.
5. `src/components/AuthNav.tsx`: Restyled navigation links and session buttons using neo-brutalist pills.
6. `src/components/catalogue/ProjectCard.tsx`: Restyled with colored thumbnail header, custom SVG motifs, category chips, 3px borders, and hard shadows.
7. `src/components/catalogue/SaveButton.tsx`: Restyled into neo-brutalist save pill button.
8. `src/components/catalogue/ExploreFilters.tsx`: Transformed into horizontal scrolling neo-brutalist pill buttons.
9. `src/components/tutorial/YouTubePlayer.tsx`: Wrapped in 3px border and 4px hard shadow with error state card supporting "Use written pattern" fallback.
10. `src/components/tutorial/GuidedSteps.tsx`: Large neo-brutalist step card with stitch count badge, instructions, tip box, and navigation controls.
11. `src/components/tutorial/WrittenInstructions.tsx`: Interactive pattern lines with US/UK terminology replacement (`sc` <-> `dc`).
12. `src/components/tutorial/TutorialViewSwitcher.tsx`: Neo-brutalist tab switcher for Video / Pattern / Guided.

### New Components & Utilities
1. `src/components/layout/AppShell.tsx`:
   * Desktop (>= 861px): Sticky left sidebar with grouped navigation links (Learn, AI, Community, Account) and square color icon tiles (`.dd`).
   * Mobile (<= 860px): Floating bottom tab bar (Home, Discover, Coach, Library, More).
   * Mobile Drawer: Triggered by "More"; slide-in menu that scrolls independently and locks page background scroll.
   * Conditional Visibility: Automatically hidden on `/`, `/login`, `/signup`, and `/onboarding`.
2. `src/components/workspace/WorkspaceCounters.tsx`: Interactive Rows, Stitches, and Repeats counters with +/- buttons, Undo, Reset, and haptic feedback.
3. `src/components/ui/OfflineBanner.tsx`: Global listener for `offline`/`online` events displaying neo-brutalist warning banner.
4. `src/components/ui/Toast.tsx`: Client-side notification toast.
5. `src/lib/mock/*`:
   * `src/lib/mock/coach.ts`: Simulated AI Coach conversation data.
   * `src/lib/mock/make.ts`: Pattern generation simulation data.
   * `src/lib/mock/stash.ts`: Yarn and hook inventory mock data.
   * `src/lib/mock/creators.ts`: Creator profiles and follow states.
   * `src/lib/mock/community.ts`: Community posts, likes, and comments.
   * `src/lib/mock/sell.ts`: Seller pricing defaults and orders.

---

## 4. Risks & Backend Incompatibilities

1. **Unimplemented Backend Tables:**
   * Features like Stash, Community posts/comments, Creator following, Seller orders, and AI Coach conversations have **zero database tables** in Supabase.
   * *Resolution:* These routes reside under `src/app/` with mock data loaded from `src/lib/mock/`. Every mock page features a visible `"Preview"` chip and a `// MOCK` header comment. No mutations are made to Supabase.
2. **Onboarding Question Count Discrepancy:**
   * The reference file defines 9 questions (`loop-app-gsap.html`), while the real backend has 8 questions (`src/lib/onboarding/questions.ts`).
   * *Resolution:* As explicitly required, we **preserve `questions.ts` exactly with its 8 questions** and restyle the UI presentation to match the reference look.
3. **Protected Routes & Middleware:**
   * `src/proxy.ts` must NOT be modified. New routes (`/profile`, `/settings`, `/coach`, `/stash`, etc.) will render gracefully and load user session if present, but won't trigger unnecessary redirect loops.
4. **GSAP Server-Side Rendering (SSR) & Next.js 16:**
   * Direct DOM access or running GSAP on the server causes hydration mismatches or node errors.
   * *Resolution:* Wrap all GSAP animations inside `useEffect` or `useGSAP` in client components (`'use client'`). Always set fallback CSS so elements are 100% visible before GSAP loads.
5. **Reduced Motion Compliance:**
   * Users with `prefers-reduced-motion: reduce` must experience instant settling without distracting transitions.
   * *Resolution:* Call `gsap.defaults({ duration: 0.01 })` when reduced motion is detected.
