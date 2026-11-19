# LOOP Project Status & Architecture Audit

**Date:** November 19, 2026  
**Auditor:** Senior Full-Stack Engineer  
**Scope:** Read-Only Audit of Codebase, Infrastructure, Database, Security, and Integrations  
**Repository Branch:** `master` (Commit `5e4255f`)

---

## 1. Overview

### Plain-Language Summary
**LOOP** is a web-based, AI-guided crochet learning platform designed to help beginner and intermediate crafters discover projects, follow synchronized multimedia tutorials (combining YouTube video embeds, step-by-step guided instructions, and written pattern formats), and track their crafting progress.

Currently, the application is in an active transition from foundational core infrastructure and design system tokens toward an interactive tutorial and learning companion. The core authentication system, project discovery catalogue (30 published projects in Supabase), user onboarding flow, personalized dashboard, and the guided tutorial view switcher are operational. However, multimodal AI capabilities, Google OAuth, interactive counters, image uploads, community features, and persistent video/step progress saving remain unbuilt or mocked.

### Actual Tech Stack & Dependency Versions
Based strictly on `package.json` and lockfile inspection:
* **Core Framework:** Next.js `16.4.5` (App Router, Turbopack dev, Webpack production build)
* **Runtime Library:** React `19.3.0` and React DOM `19.3.0`
* **Language:** TypeScript `^5` (`5.x` strict mode, targeted for ES2017)
* **Styling & Design System:** Tailwind CSS `^4.0.0` (using `@tailwindcss/postcss` and `@tailwindcss/turbopack`)
* **Database & Auth Client:** 
  * `@supabase/ssr` `^0.12.7` (Cookie-based session synchronization across Server Components, Route Handlers, and Client Components)
  * `@supabase/supabase-js` `^2.119.0`
* **Linter & Code Quality:** ESLint `^9` with `eslint-config-next` (`16.4.5`)
* **Video Integration:** YouTube IFrame Player Embed API via privacy-enhanced `youtube-nocookie.com` and HTML5 `postMessage` listener.
* **Testing:** Custom Node.js ES-module test runner (`node src/lib/catalogue/__tests__/recommendations.test.mjs`)

---

## 2. Folder and Architecture Map

### Repository Tree & Folder Purpose
```text
loop/
├── .next/                                # Next.js compilation cache and build artifacts
├── docs/                                 # Architectural decisions, product specs, and audits
│   ├── decisions.md                      # Log of 10 architectural decisions (data model, auth, video licensing)
│   ├── product-plan.md                   # 14-day execution plan and feature targets
│   ├── status.md                         # Milestone log through Day 10
│   ├── tutorial-review-checklist.md      # Content safety, copyright, and timestamp verification guidelines
│   └── PROJECT_STATUS.md                 # This comprehensive system audit report
├── public/                               # Static web assets (SVGs, icons, static illustrations)
├── src/
│   ├── app/                              # Next.js App Router pages, layouts, and route handlers
│   │   ├── api/health/supabase/route.ts  # Health check endpoint for database connectivity
│   │   ├── auth/                         # Authentication route handlers and server actions
│   │   │   ├── actions.ts                # Server actions: signUpAction, signInAction, signOutAction
│   │   │   ├── callback/route.ts         # OAuth and email verification code exchange handler
│   │   │   └── signout/route.ts          # POST form fallback for session termination
│   │   ├── dashboard/page.tsx            # Protected user workspace with personalized recommendations
│   │   ├── dev/tutorial-preview/         # Dev-only preview for draft tutorials and testing views
│   │   ├── explore/page.tsx              # Catalogue search, category/difficulty filtering, project cards
│   │   ├── login/page.tsx                # User sign-in interface (redesigned split layout)
│   │   ├── my-projects/page.tsx          # Saved projects library
│   │   ├── onboarding/                   # 8-step preference questionnaire flow and server actions
│   │   │   ├── actions.ts                # Server actions: saveOnboardingStepAction, completeOnboardingAction
│   │   │   └── page.tsx                  # Interactive questionnaire page
│   │   ├── projects/                     # Project details and tutorial playback routes
│   │   │   ├── [slug]/                   # Dynamic project details and tutorial index
│   │   │   └── actions.ts                # Server action: toggleSaveProjectAction
│   │   ├── signup/page.tsx               # User sign-up interface (redesigned split layout)
│   │   ├── favicon.ico                   # Application browser favicon
│   │   ├── globals.css                   # Tailwind v4 theme, fonts (Fraunces, Inter), and color tokens
│   │   ├── layout.tsx                    # Root HTML layout and global font setup
│   │   └── page.tsx                      # Public landing page with hero, tilted cards, and CTA banner
│   ├── components/                       # Shared UI and domain components
│   │   ├── catalogue/                    # Catalogue UI (ProjectCard, SaveButton, SearchFilters)
│   │   ├── layout/                       # Shared navigation and structural components (Navbar, Footer)
│   │   ├── tutorial/                     # Multimedia tutorial player (YouTubePlayer, GuidedSteps, WrittenInstructions)
│   │   └── ui/                           # Design system primitives (Card, Chip, PillButton, Logo)
│   ├── lib/                              # Core business logic, database queries, and utilities
│   │   ├── catalogue/                    # Project queries, search sanitization, and recommendation heuristics
│   │   ├── onboarding/                   # Questionnaire definitions (8 questions) and type definitions
│   │   ├── supabase/                     # Supabase client instantiation (client, server, and proxy)
│   │   ├── tutorials/                    # Tutorial and pattern step data access queries and types
│   │   ├── utils/                        # Formatting and helper utilities
│   │   └── youtube/                      # YouTube URL parsing and video ID extraction utilities
│   └── proxy.ts                          # Next.js edge/server session middleware entrypoint
└── supabase/                             # Database infrastructure, migrations, seeds, and SQL test suites
    ├── migrations/                       # 4 versioned SQL migrations establishing schemas and RLS
    ├── seeds/                            # 4 SQL seed scripts (starter projects, fixtures, 30 projects, video drafts)
    └── tests/                            # Comprehensive pgTAP/SQL RLS security test suites
```

### Data Flow Architecture
1. **Browser to Application Server:**
   * User navigates pages; Next.js Server Components render initial HTML on the server.
   * Session state is checked on every request via `src/proxy.ts` -> `src/lib/supabase/proxy.ts` (`updateSession`), which refreshes auth tokens stored in HTTP cookies.
   * Protected routes (`/dashboard`, `/onboarding`, `/my-projects`) redirect unauthenticated visitors to `/login`.
   * Guest routes (`/login`, `/signup`) redirect authenticated users to `/dashboard` or `/onboarding`.
2. **Server Actions & Route Handlers:**
   * Auth, onboarding, and project-saving mutations execute via Next.js Server Actions (`'use server'`).
   * The server actions initialize a scoped Supabase server client reading from and writing to cookies (`@supabase/ssr`).
   * Database mutations respect PostgreSQL Row Level Security (RLS) policies scoped to `auth.uid()`.
3. **Database Layer (Supabase PostgreSQL):**
   * All project reads and preference updates execute against Supabase PostgreSQL via PostgREST.
   * When an auth user is created in `auth.users`, an automated database trigger (`on_auth_user_created`) inserts a corresponding blank record into `public.profiles`.
4. **External Services:**
   * **YouTube:** The client browser directly requests iframe players from `https://www.youtube-nocookie.com/embed/{id}`. There are no server-side outbound calls to YouTube APIs.
   * **AI Provider:** Currently no data flows to any external AI provider.

---

## 3. Backend and Database

### Table Schemas, Constraints, Keys & Indexes

#### 1. `public.profiles`
* **Purpose:** Stores user profile metadata, skill levels, and onboarding questionnaire answers.
* **Columns:**
  * `id` (`uuid`, Primary Key, `references auth.users(id) on delete cascade`)
  * `display_name` (`text`, nullable)
  * `skill_level` (`text`, check constraint: `in ('beginner', 'intermediate', 'advanced')`)
  * `learning_style` (`text`, check constraint: `in ('visual', 'reading', 'interactive')`)
  * `interested_in` (`text[]`, default `'{}'`)
  * `onboarding_completed` (`boolean`, default `false`)
  * `onboarding_preferences` (`jsonb`, default `'{}'::jsonb`)
  * `created_at` (`timestamptz`, default `now()`)
  * `updated_at` (`timestamptz`, default `now()`)
* **Indexes:** Primary key index on `id`.
* **Triggers:** Populated automatically upon signup by `public.handle_new_user()` listening to `auth.users`.

#### 2. `public.projects`
* **Purpose:** Master catalogue of crochet patterns and projects.
* **Columns:**
  * `id` (`uuid`, Primary Key, default `gen_random_uuid()`)
  * `slug` (`text`, not null, unique)
  * `title` (`text`, not null)
  * `description` (`text`, nullable)
  * `category` (`text`, not null, check constraint: `in ('garment', 'accessory', 'home', 'amigurumi', 'blanket', 'other')`)
  * `difficulty` (`text`, not null, check constraint: `in ('beginner', 'easy', 'intermediate', 'advanced')`)
  * `image_url` (`text`, nullable)
  * `published` (`boolean`, default `false`)
  * `created_at` (`timestamptz`, default `now()`)
  * `updated_at` (`timestamptz`, default `now()`)
  * `estimated_minutes` (`integer`, check constraint: `estimated_minutes > 0`)
  * `materials` (`text[]`, default `'{}'`)
  * `skills` (`text[]`, default `'{}'`)
  * `skills_text` (`text`, default `''`, indexed for text searching)
* **Indexes:**
  * `projects_pkey` on `id`
  * `projects_slug_key` on `slug` (unique)
  * `projects_category_idx` & `idx_projects_category` on `category`
  * `projects_difficulty_idx` & `idx_projects_difficulty` on `difficulty`
  * `projects_published_idx` on `published`
* **Triggers:** `update_project_skills_text` trigger invokes `public.handle_project_skills_text()` on INSERT/UPDATE to keep `skills_text` synchronized for search.

#### 3. `public.user_projects`
* **Purpose:** Join table linking users to saved, in-progress, or completed projects.
* **Columns:**
  * `id` (`uuid`, Primary Key, default `gen_random_uuid()`)
  * `user_id` (`uuid`, not null, `references auth.users(id) on delete cascade`)
  * `project_id` (`uuid`, not null, `references public.projects(id) on delete cascade`)
  * `status` (`text`, not null, default `'saved'`, check constraint: `in ('saved', 'in_progress', 'completed')`)
  * `notes` (`text`, nullable)
  * `created_at` (`timestamptz`, default `now()`)
  * `updated_at` (`timestamptz`, default `now()`)
* **Constraints & Indexes:**
  * `user_projects_pkey` on `id`
  * Unique constraint on `(user_id, project_id)`
  * `user_projects_user_id_idx` on `user_id`
  * `user_projects_project_id_idx` on `project_id`

#### 4. `public.learning_progress`
* **Purpose:** Stores granular user progress per project (current step, video playback offset).
* **Columns:**
  * `id` (`uuid`, Primary Key, default `gen_random_uuid()`)
  * `user_id` (`uuid`, not null, `references auth.users(id) on delete cascade`)
  * `project_id` (`uuid`, not null, `references public.projects(id) on delete cascade`)
  * `current_step` (`integer`, default `0`)
  * `total_steps` (`integer`, default `0`)
  * `video_position_seconds` (`integer`, default `0`)
  * `completed` (`boolean`, default `false`)
  * `last_accessed_at` (`timestamptz`, default `now()`)
  * `created_at` (`timestamptz`, default `now()`)
  * `updated_at` (`timestamptz`, default `now()`)
* **Constraints & Indexes:**
  * `learning_progress_pkey` on `id`
  * Unique constraint on `(user_id, project_id)`
  * `learning_progress_user_id_idx` on `user_id`
  * `learning_progress_project_id_idx` on `project_id`

#### 5. `public.tutorials`
* **Purpose:** Curated multimedia tutorial tracks attached to projects.
* **Columns:**
  * `id` (`uuid`, Primary Key, default `gen_random_uuid()`)
  * `project_id` (`uuid`, not null, `references public.projects(id) on delete cascade`)
  * `tutorial_key` (`text`, not null, default `'primary'`)
  * `title` (`text`, not null)
  * `creator_attribution` (`text`, not null)
  * `source_license` (`text`, not null, check constraint: `in ('original_loop', 'cc_by_4_0', 'cc_by_sa_4_0', 'youtube_standard_embed_only', 'permission_granted')`)
  * `permission_evidence_url` (`text`, nullable)
  * `source_video_url` (`text`, nullable)
  * `review_status` (`text`, not null, default `'draft'`, check constraint: `in ('draft', 'under_review', 'verified_published', 'rejected')`)
  * `terminology` (`text`, not null, default `'US'`, check constraint: `in ('US', 'UK')`)
  * `materials_json` (`jsonb`, default `'[]'::jsonb`)
  * `tools_json` (`jsonb`, default `'[]'::jsonb`)
  * `abbreviations_json` (`jsonb`, default `'[]'::jsonb`)
  * `created_at` (`timestamptz`, default `now()`)
  * `updated_at` (`timestamptz`, default `now()`)
* **Constraints & Indexes:**
  * `tutorials_pkey` on `id`
  * Unique constraint on `(project_id, tutorial_key)`
  * `tutorials_project_tutorial_key_idx` on `(project_id, tutorial_key)`
  * `tutorials_project_id_idx` on `project_id`
  * `tutorials_review_status_idx` on `review_status`

#### 6. `public.pattern_steps`
* **Purpose:** Discrete sequential steps for guided/written tutorial views.
* **Columns:**
  * `id` (`uuid`, Primary Key, default `gen_random_uuid()`)
  * `tutorial_id` (`uuid`, not null, `references public.tutorials(id) on delete cascade`)
  * `step_number` (`integer`, not null, check constraint: `step_number > 0`)
  * `step_identifier` (`text`, not null)
  * `instruction` (`text`, not null)
  * `stitch_count` (`text`, nullable)
  * `maker_tip` (`text`, nullable)
  * `video_timestamp_seconds` (`integer`, nullable, check constraint: `video_timestamp_seconds >= 0`)
  * `timestamp_verified` (`boolean`, default `false`)
  * `created_at` (`timestamptz`, default `now()`)
  * `updated_at` (`timestamptz`, default `now()`)
* **Constraints & Indexes:**
  * `pattern_steps_pkey` on `id`
  * Unique constraint on `(tutorial_id, step_number)`
  * Unique constraint on `(tutorial_id, step_identifier)`
  * `pattern_steps_tutorial_step_idx` on `(tutorial_id, step_number)`
  * `pattern_steps_tutorial_id_idx` on `tutorial_id`

---

### Database Migrations Summary
1. `20261107000000_initial_schema.sql`:
   * Creates tables `profiles`, `projects`, `user_projects`, `learning_progress`.
   * Enables RLS on all 4 tables.
   * Defines trigger `handle_new_user()` on `auth.users` to automatically populate `profiles`.
2. `20261107000001_project_details.sql`:
   * Adds `estimated_minutes`, `materials text[]`, and `skills text[]` to `projects`.
   * Adds performance indexes on `category` and `difficulty`.
3. `20261107000002_tutorials_schema.sql`:
   * Creates `tutorials` and `pattern_steps` tables.
   * Implements strict check constraints for licensing, review statuses, and terminology.
   * Establishes transitive RLS policies ensuring only `verified_published` tutorials attached to `published` projects can be queried by public users.
4. `20261108000000_multiple_tutorials_per_project.sql`:
   * Adds `tutorial_key` to `tutorials` and updates unique constraint from `(project_id)` to `(project_id, tutorial_key)`.
   * Adds `skills_text` to `projects` maintained via trigger `handle_project_skills_text()` for substring search.

---

### Row Level Security (RLS) Status
Every table in the database has RLS explicitly enabled:

| Table | RLS Enabled | Policies Defined | Permitted Operations |
| :--- | :--- | :--- | :--- |
| `profiles` | **YES** | `profiles_select_own`, `profiles_insert_own`, `profiles_update_own`, `profiles_delete_own` | Authenticated users can only SELECT, INSERT, UPDATE, or DELETE where `auth.uid() = id`. |
| `projects` | **YES** | `projects_select_published` | Public (anon and authenticated) can only SELECT rows where `published = true`. Public writes blocked. |
| `user_projects` | **YES** | `user_projects_select_own`, `user_projects_insert_own`, `user_projects_update_own`, `user_projects_delete_own` | Authenticated users can only SELECT, INSERT, UPDATE, or DELETE rows where `auth.uid() = user_id`. |
| `learning_progress`| **YES** | `learning_progress_select_own`, `learning_progress_insert_own`, `learning_progress_update_own`, `learning_progress_delete_own` | Authenticated users can only SELECT, INSERT, UPDATE, or DELETE rows where `auth.uid() = user_id`. |
| `tutorials` | **YES** | `tutorials_select_verified_published` | Public can only SELECT rows where `review_status = 'verified_published'` AND parent project `published = true`. Public writes blocked. |
| `pattern_steps` | **YES** | `pattern_steps_select_verified` | Public can only SELECT steps where the parent tutorial is `verified_published` and parent project is `published = true`. Public writes blocked. |

*Tables with no RLS:* **None**. All 6 tables are locked down.

---

### Storage Buckets
* **Status:** **NONE CREATED / MISSING**.
* There are no Supabase Storage buckets configured in migrations, seeds, or client code.
* Image uploads, user profile avatars, and project progress photos currently have no storage infrastructure or access rules.

---

## 4. Authentication

### Authentication State & Flow Analysis
* **Email & Password Authentication:** **Done**. Fully implemented using `@supabase/ssr`. Supports account registration (`signUpAction`), user login (`signInAction`), and logout (`signOutAction` and `/auth/signout` route). Client forms feature real-time client validation (password length, email structure, matching confirmation) and server-side error banners.
* **Google Sign-In (OAuth):** **Missing**. No `signInWithOAuth` invocation or Google button exists in `src/app/login/page.tsx` or `src/app/signup/page.tsx`. The OAuth callback handler `src/app/auth/callback/route.ts` is ready to exchange OAuth authorization codes, but the client trigger is unbuilt.
* **Sign-Up & Onboarding Flow:**
  1. User signs up via `/signup`.
  2. Database trigger creates an initial `profiles` record with `onboarding_completed = false`.
  3. `src/proxy.ts` detects `onboarding_completed === false` and intercepts access to `/dashboard`, redirecting the user to `/onboarding`.
  4. User answers the 8-step questionnaire. Each answer is saved progressively to `profiles.onboarding_preferences` via `saveOnboardingStepAction`.
  5. Upon completion, `completeOnboardingAction` sets `onboarding_completed = true` and redirects to `/dashboard`.
* **Session Handling & Route Guards:**
  * Guard logic lives in `src/proxy.ts` (invoking `src/lib/supabase/proxy.ts`).
  * Protected routes: `/dashboard`, `/onboarding`, `/my-projects`. Unauthenticated access redirects to `/login`.
  * Guest-only routes: `/login`, `/signup`. Authenticated access redirects to `/dashboard` (or `/onboarding` if incomplete).
* **Logout:** **Done**. Handled via server action `signOutAction()` or POST to `/auth/signout/route.ts`. Clears cookies and redirects cleanly to `/login` or `/`.

---

## 5. API Routes and Server Logic

| Endpoint / Server Action | Method | Path / Location | Purpose | Auth Required | Error Handling & Validation |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `signUpAction` | Server Action | `src/app/auth/actions.ts` | Registers new user with email & password | No | Validates email syntax, password >= 6 chars, password matching. Returns structured `{ error: string }`. |
| `signInAction` | Server Action | `src/app/auth/actions.ts` | Authenticates existing user | No | Validates non-empty inputs; catches Supabase auth errors; redirects based on onboarding status. |
| `signOutAction` | Server Action | `src/app/auth/actions.ts` | Clears Supabase auth session | Yes | Calls `supabase.auth.signOut()`; redirects to `/login`. |
| `saveOnboardingStepAction` | Server Action | `src/app/onboarding/actions.ts` | Saves single onboarding question response | **Yes** | Validates user session; validates `questionId`; merges response into `onboarding_preferences` JSONB. |
| `completeOnboardingAction`| Server Action | `src/app/onboarding/actions.ts` | Finalizes onboarding questionnaire | **Yes** | Validates user session; writes preferences to `profiles`; marks `onboarding_completed = true`; redirects to `/dashboard`. |
| `toggleSaveProjectAction` | Server Action | `src/app/projects/actions.ts` | Toggles project bookmarking in `user_projects` | **Yes** | Requires auth (redirects to `/login`); checks project existence; prevents deleting projects marked `in_progress` or `completed`. |
| Auth Callback Handler | `GET` | `/auth/callback/route.ts` | Exchanges OAuth or email verification `code` for session | No | Validates `code` presence; validates `next` parameter against open-redirect vulnerability (must start with `/` and not `//`). |
| Sign-out Route Handler | `POST` | `/auth/signout/route.ts` | Fallback form post endpoint for logout | Yes | Terminates session; returns HTTP 303 redirect to `/`. |
| Supabase Health Check | `GET` | `/api/health/supabase/route.ts` | Verifies PostgreSQL connectivity and latency | No (Dev only) | Checks `NODE_ENV === 'development'`. Returns 403 Forbidden in production; measures latency and queries `projects` count. |

---

## 6. External Integrations

| Integration | Status | Implementation Location | What Works | What is Mocked / Incomplete | Required to Switch to Real |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Supabase Database & Auth** | **REAL** | `src/lib/supabase/*`, `supabase/` | Auth sessions, cookie sync, 6 tables, RLS policies, 30 published catalogue projects connected and queried live. | None. Production-ready PostgreSQL connection. | Already connected and functional via `.env.local`. |
| **YouTube Data API (v3 REST)** | **MOCKED / NOT IMPLEMENTED** | `src/lib/youtube/parseVideoId.ts` | Client-side regex parsing of YouTube video IDs from URLs. | No REST API integration. No automated metadata fetch, channel lookups, or playlist synchronization. | Provision Google Cloud Project, enable YouTube Data API v3, add `YOUTUBE_API_KEY`, implement backend client. |
| **YouTube IFrame Player** | **REAL** | `src/components/tutorial/YouTubePlayer.tsx` | Embeds player via `youtube-nocookie.com`, listens for `postMessage` error events (codes 101, 150, 100, 2), displays fallback notice. | Video playback position does not sync to database progress. | Add event listener for `onStateChange` and throttle updates to `learning_progress`. |
| **Multimodal AI Provider** | **NOT STARTED** | None (`docs/decisions.md` lists as "Open") | None. Zero lines of code or provider SDKs installed. | All AI capabilities (coach, pattern generator, image analysis) are completely unbuilt. | Choose provider (Gemini / OpenAI / Anthropic), install SDK, add API keys to environment, build prompt pipelines. |
| **Image Upload & Storage** | **NOT STARTED** | None | None. Only static URLs (`image_url` string) stored in DB. | No image upload endpoint, no drag-and-drop UI, no Supabase Storage bucket. | Create Supabase storage bucket (`project-images`), define storage RLS policies, build upload server action and UI component. |

### Environment Variables Audit
Inspected across `.env.example` and `.env.local` without exposing secret credentials:

| Variable Name | Exposure | Status in Project |
| :--- | :--- | :--- |
| `NEXT_PUBLIC_SUPABASE_URL` | Public (Client & Server) | **SET** (Valid URL configured in `.env.local`) |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Public (Client & Server) | **SET** (Valid Supabase publishable key configured in `.env.local`) |
| `SUPABASE_SERVICE_ROLE_KEY` | Secret (Server only) | **MISSING** (Not present in `.env.example` or `.env.local`) |
| `YOUTUBE_API_KEY` | Secret (Server only) | **MISSING** (Not present in `.env.example` or `.env.local`) |
| `GEMINI_API_KEY` / `OPENAI_API_KEY` | Secret (Server only) | **MISSING** (Not present in `.env.example` or `.env.local`) |

---

## 7. Feature Status Against Planned Pages

| Feature or Page | UI Built | Backend Wired | Data Source (Real/Mock) | Status | Notes |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Landing page** | Complete | Complete | Real | **Complete** | Responsive hero, tilted cards, How it works, CTA banner; queries real featured projects from DB. |
| **Sign up and log in (Google and email)** | Partial | Partial | Real | **Partial** | Email/password sign-up, sign-in, validation, and error states are complete. Google OAuth button and flow are missing. |
| **Onboarding (9 questions, answers saved)** | Partial | Partial | Real | **Partial** | Questionnaire saves answers to `profiles.onboarding_preferences`. **Discrepancy:** Exactly 8 questions are implemented in code (`TOTAL_QUESTIONS = 8`), whereas specification requested 9. |
| **Dashboard / home, with recommendations** | Complete | Complete | Real | **Complete** | Welcome banner, learning preference tiles, account details, and up to 3 personalized recommended projects scored via `rankProjectsForUser`. |
| **Discover and search with filters** | Complete | Complete | Real | **Complete** | `/explore` features live text search, category and difficulty dropdowns, count indicator, and functional Save buttons across 30 real database projects. |
| **My library (planned, in progress, completed)** | Partial | Partial | Real | **Partial** | `/my-projects` displays saved projects. Database supports `status` ('saved', 'in_progress', 'completed'), but UI has no tabs or filtering for distinct library buckets. |
| **Project workspace: video, written pattern, step-by-step modes** | Complete | Partial | Real / Mocked | **Partial** | Player with Video, Written, and Guided step-by-step modes is fully built. Real DB query exists (`getTutorialWithStepsBySlug`), but all 30 production projects currently have 0 verified tutorials (only dev preview fixture has steps). |
| **Clickable timestamps (verified vs estimated)** | Not started | Partial | Real (Schema only) | **Not started** | Schema columns `video_timestamp_seconds` and `timestamp_verified` exist on `pattern_steps`, but values are null in fixtures and no UI exists to seek video to timestamp. |
| **Progress saving (video position, last step)** | Not started | Partial | Real (Schema only) | **Not started** | `learning_progress` table exists in PostgreSQL, but there is zero frontend or backend code writing video playback seconds or step completion to it. |
| **Notes and progress photos** | Not started | Partial | None | **Not started** | `user_projects.notes` column exists in database schema, but no notes UI, photo upload UI, or storage bucket exists. |
| **Row, stitch and repeat counters** | Not started | Not started | None | **Not started** | No counter components, state management, or persistence logic exist. |
| **Stash (yarn and hooks)** | Not started | Not started | None | **Not started** | Stash management is completely unbuilt (no schema, no routes, no UI). |
| **AI Coach & shared learning-context model** | Not started | Not started | None | **Not started** | Multimodal AI coach is completely unbuilt (no SDK, no routes, no prompt templates). |
| **"I want to make this" (image upload, AI pattern)**| Not started | Not started | None | **Not started** | Image-to-pattern generation flow is completely unbuilt. |
| **Creators, Community (posts, photos, likes), Seller tools** | Not started | Not started | None | **Not started** | Social, community, and seller marketplace features are completely unbuilt. |
| **Profile and Settings (including US/UK stitch terms)**| Partial | Partial | Real | **Partial** | Preferences viewable on dashboard with link to `/onboarding`. No dedicated `/profile` or `/settings` page; no US/UK terminology toggle setting exists. |
| **Error states: 404, offline, embed error, AI error** | Partial | Partial | Real | **Partial** | Next.js default 404 is active; YouTube embed error handling (codes 101/150/100/2) is implemented in `YouTubePlayer.tsx`. Offline banner and AI error handling do not exist. |

---

## 8. Quality Checks

### Verification Command Results
* **TypeScript Compilation (`npm run typecheck` / `tsc --noEmit`):**  
  **0 errors**. All types, interfaces, database entity mappings, and server actions pass type checking cleanly.
* **ESLint (`npm run lint` / `eslint`):**  
  **0 errors, 0 warnings**. Strict linting rules pass across the entire codebase.
* **Production Build (`npm run build` / `next build --webpack`):**  
  **Passed (Exit Code 0)**. All pages, layouts, and static routes compile successfully.
* **Unit Tests (`node src/lib/catalogue/__tests__/recommendations.test.mjs`):**  
  **7 passing tests** across 2 suites (`rankProjectsForUser`: 5 tests; `sanitizeSearchQuery`: 2 tests).

### Security Observations
1. **Row Level Security (RLS):** All 6 tables have RLS enabled with granular policies. Sensitive tables (`profiles`, `user_projects`, `learning_progress`) strictly enforce `auth.uid() = user_id`. Public tables (`projects`, `tutorials`, `pattern_steps`) are read-only for verified and published content.
2. **Open-Redirect Protection:** The OAuth callback handler `src/app/auth/callback/route.ts` contains explicit sanitization ensuring redirect destinations start with `/` and not `//`, preventing external domain phishing.
3. **YouTube IFrame Hardening:** The YouTube player uses `youtube-nocookie.com` to minimize cookie tracking and includes strict origin and source checking in `window.addEventListener('message')` listeners.
4. **Environment Variables:** No secret keys or database service role credentials are leaked in client code. Only `NEXT_PUBLIC_` variables are exposed to the browser.

### Technical Debt & Codebase Observations
* **Zero TODO/FIXME comments:** A global scan reveals 0 unaddressed `TODO`, `FIXME`, or `HACK` markers in the source tree.
* **Database Deadlock / Concurrency Protection:** `toggleSaveProjectAction` safely handles status checks before record deletion to prevent accidental loss of user progress.
* **Dead Code / Stale Fixtures:** The project details page `/projects/[slug]` still has a commented-out dev fallback to `practice-square-tutorial`.
* **Missing Index for User Project Status:** While `user_id` and `project_id` are indexed in `user_projects`, a compound index on `(user_id, status)` will be needed once library filtering (saved vs in_progress vs completed) is implemented.

---

## 9. Git and Deployment

### Version Control Status
* **Active Branch:** `master`
* **Working Tree:** Clean (all files committed up to `5e4255f`).
* **Last 10 Commits:**
  1. `5e4255f` 2026-11-15 redesign guided tutorial
  2. `6694245` 2026-11-15 redesign auth pages
  3. `ca3c2a7` 2026-11-15 redesign dashboard
  4. `639fd68` 2026-11-15 redesign explore
  5. `8e5af34` 2026-11-15 redesign homepage
  6. `ddea008` 2026-11-15 design foundation
  7. `dbc8935` 2026-11-15 feat: adopt Learning Curve script font for lowercase loop brand across all pages
  8. `9eeae54` 2026-11-14 feat(day10): implement Guided Steps mode with per-step navigation and dev preview
  9. `843f809` 2026-11-11 feat(day9): implement written instructions mode, tutorial view switcher, and safe draft preview
  10. `cade970` 2026-11-09 fix(validation): iframe origin+source verification, export instant=false, build script

### Deployment Configuration
* **Hosting Target:** Currently configured for standard Next.js deployment.
* **Platform Configurations:** No `vercel.json`, `netlify.toml`, or `Dockerfile` exists in the repository. The project relies on default Next.js server runtime (`next start`).
* **Build Command:** `next build --webpack` (Turbopack used in development, Webpack used for stable production bundle compilation).

---

## 10. Gaps and Recommended Next Steps

### Prioritized MVP Roadmap

```mermaid
flowchart TD
    G1["1. Real Tutorial Content & Seeds"] --> G2["2. Progress Persistence (Steps & Video)"]
    G2 --> G3["3. Clickable Timestamps & Video Sync"]
    G3 --> G4["4. Google OAuth Sign-In"]
    G4 --> G5["5. Library Tabs (Saved/Active/Done)"]
    G5 --> G6["6. Interactive Counters & Stash"]
    G6 --> G7["7. Multimodal AI Coach Integration"]
```

#### 1. Publish Real Tutorial Steps for Catalogue Projects
* **Priority:** P0 (Critical blocker for core user value)
* **Size:** Medium (M)
* **Dependencies:** None
* **Description:** Currently, all 30 catalogue projects show "Tutorial coming soon" because no verified tutorials exist in the production database (only the dev preview has a fixture). Seed 3 to 5 full tutorials with verified `pattern_steps`.

#### 2. Implement Progress Persistence (`learning_progress`)
* **Priority:** P0 (Core MVP feature)
* **Size:** Small (S)
* **Dependencies:** Real tutorial content
* **Description:** Wire the Guided Mode's Next/Previous buttons and video player time updates to write to the `learning_progress` table so users can resume where they left off.

#### 3. Wire Clickable Video Timestamps
* **Priority:** P1 (High)
* **Size:** Small (S)
* **Dependencies:** Progress persistence & YouTube IFrame API
* **Description:** Populate `video_timestamp_seconds` in `pattern_steps` and wire step clicks in the UI to call `player.seekTo(seconds, true)`.

#### 4. Implement Google OAuth Sign-In
* **Priority:** P1 (High)
* **Size:** Small (S)
* **Dependencies:** Supabase Google OAuth Provider credentials
* **Description:** Add the "Continue with Google" button to `/login` and `/signup` calling `supabase.auth.signInWithOAuth({ provider: 'google' })`.

#### 5. Build My Library Tabs & Status Toggles
* **Priority:** P1 (High)
* **Size:** Small (S)
* **Dependencies:** None
* **Description:** Update `/my-projects` to display filtered tabs: "In Progress", "Saved / Planned", and "Completed", with buttons to change project status.

#### 6. Interactive Row & Stitch Counters
* **Priority:** P2 (Medium)
* **Size:** Medium (M)
* **Dependencies:** Progress persistence
* **Description:** Add floating or inline stitch/row counter widgets on the Guided Tutorial screen with local storage fallback and database persistence.

#### 7. Multimodal AI Coach Integration
* **Priority:** P3 (Future Horizon)
* **Size:** Large (L)
* **Dependencies:** AI Provider account and API key setup
* **Description:** Establish AI SDK client, implement crochet domain system prompts, build chat side-drawer, and feed current project/step context to the model.

### Key Technical Risks
1. **YouTube IFrame Restrictions & Copyright Takedowns:** External YouTube creators can disable embeds (codes 101/150) or delete videos at any time. A automated background health check or curation workflow is essential.
2. **Third-Party Pattern Copyright:** Scraping or hosting written patterns without explicit Creative Commons licenses or creator permission poses legal risks. Adhere strictly to `docs/tutorial-review-checklist.md`.
3. **Database Performance on Free Tier:** As text search and progress sync scale, ensure composite indexes on `(user_id, project_id)` and full-text search indexes on `projects` remain efficient.
