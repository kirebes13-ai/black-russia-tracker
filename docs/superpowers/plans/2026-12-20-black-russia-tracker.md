# Black Russia Tracker Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build and launch a responsive Black Russia earnings tracker PWA with Supabase persistence for shifts and resales.

**Architecture:** A Next.js App Router client dashboard owns the three-tab shell and shared loaded data. Small focused modules provide Supabase access, amount parsing/formatting, period calculations, and typed domain models. Supabase is the source of truth; the browser reloads records on initial load, tab changes, window focus, and mutations, with a lightweight realtime subscription for active shifts when available.

**Tech Stack:** Next.js, React, TypeScript, Tailwind CSS, `@supabase/supabase-js`, Lucide React, Framer Motion, PWA manifest, CSS safe-area support.

**Spec:** `docs/superpowers/specs/2026-12-20-black-russia-tracker-design.md`

## Global Constraints

- Use App Router and TypeScript.
- Use `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` in `.env.local` and client code.
- Main navigation order is exactly Главная, Работа, Перепродажа.
- Positive values display green with `+`; negative values display red with `-`.
- Accept amount inputs `45к`, `1.5кк`, and ordinary numbers; store integer rubles.
- Use light background `#F4F6FA`, white elevated cards, 22px radius, soft shadows, and bright gradients.
- Do not add authentication UI in this release.

## Review Focus

- `1.5кк`, `45к`, spaces, commas, and empty amount input must parse predictably; parser tests pin this in Task 2.
- A shift that crosses midnight must count in the correct local calendar period; period tests pin this in Task 2.
- An active shift must remain after reload and be visible as one active card; data and dashboard behavior pin this in Tasks 3 and 5.
- Zero and negative profit must not receive a positive sign or green styling; formatting tests pin this in Task 2 and UI review in Task 5.
- iPhone safe-area and desktop/mobile navigation must remain usable; responsive shell and metadata are checked in Task 4 and Task 6.

---

### Task 1: Scaffold the Next.js app and project configuration

**Files:**
- Create: `package.json`, `tsconfig.json`, `next.config.ts`, `postcss.config.mjs`, `tailwind.config.ts`, `src/app/layout.tsx`, `src/app/page.tsx`, `src/app/globals.css`, `.gitignore`, `.env.local`
- Create: `public/manifest.json`, `public/icons/*` (simple app icon assets)

**Interfaces:**
- Produces a runnable App Router shell at `/` and the dependency/runtime configuration consumed by later tasks.

- [ ] **Step 1: Create the Next.js project files and install the requested dependencies**

Use current stable compatible versions of Next.js, React, Tailwind CSS, Lucide React, Framer Motion, and `@supabase/supabase-js`; configure TypeScript and the App Router.

- [ ] **Step 2: Add the exact Supabase environment variables to `.env.local`**

Set `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` to the values supplied by the user. Keep `.env.local` ignored by Git.

- [ ] **Step 3: Add PWA metadata and a minimal installable manifest**

Configure `layout.tsx` metadata for the app name, theme color, viewport, Apple web app capability, and status bar. Add `public/manifest.json` with standalone display, light theme, portrait support, and icon references.

- [ ] **Step 4: Create the global visual foundation**

Define the light background, font stack, card radius/shadow utilities, positive/negative color classes, safe-area padding helpers, and responsive layout defaults in `globals.css` and Tailwind configuration.

- [ ] **Step 5: Run the development build check**

Run: `npm run build`
Expected: the empty shell builds successfully.

### Task 2: Add domain types and pure amount/period utilities

**Files:**
- Create: `src/lib/types.ts`
- Create: `src/lib/amounts.ts`
- Create: `src/lib/periods.ts`
- Create: `src/lib/amounts.test.ts`, `src/lib/periods.test.ts`

**Interfaces:**
- Produces `Shift`, `Resale`, `JobType`, `parseGameAmount(value: string): number | null`, `formatRubles(value: number): string`, `formatSignedRubles(value: number): string`, and period/stat helpers consumed by data and UI tasks.

- [ ] **Step 1: Write parser and formatter tests**

Cover `45к -> 45000`, `1.5кк -> 1500000`, ordinary integer input, decimal comma, spaces, empty/invalid input, and signed formatting for positive, negative, and zero values.

- [ ] **Step 2: Implement `parseGameAmount(value: string): number | null` and currency formatters**

Normalize spaces and comma decimals, support suffixes `к` and `кк` case-insensitively, round to integer rubles, and return `null` for empty or invalid input. `formatSignedRubles` must include `+` only for values greater than zero and `-` for values below zero.

- [ ] **Step 3: Write period/stat tests**

Cover local today, local week start, all-time filtering, completed-shift-only hourly averages, and zero-duration/empty-record behavior.

- [ ] **Step 4: Implement typed domain models and period/stat helpers**

Define nullable end/sale fields for active records and helpers for today/week filtering, completed profit totals, average daily profit, and average hourly profit using completed shifts only.

- [ ] **Step 5: Run utility tests**

Run: `npm test -- --runInBand`
Expected: parser and period tests pass.

### Task 3: Add Supabase client, schema SQL, and repository operations

**Files:**
- Create: `src/lib/supabase.ts`
- Create: `src/lib/repository.ts`
- Create: `supabase/schema.sql`

**Interfaces:**
- Consumes domain types and amount helpers from Task 2.
- Produces `loadTrackerData()`, `startShift(input)`, `finishShift(id, endBalance)`, `createResale(input)`, and `sellResale(id, sellPrice)` with typed results for the dashboard.

- [ ] **Step 1: Write the SQL schema and access policies**

Create `shifts` and `resales` with UUID primary keys, timestamps, integer monetary fields, nullable completion fields, generated-safe defaults, checks for required values, indexes for active/history queries, and policies granting the first version's public client select/insert/update access.

- [ ] **Step 2: Implement the browser Supabase client**

Read the two public environment variables, create one browser-safe client, and fail with a clear configuration error if either is missing.

- [ ] **Step 3: Implement repository reads and mutations**

Load shifts and resales ordered by newest activity. Starting a shift inserts only an active row. Finishing updates end time, end balance, and profit as `end_balance - start_balance`. Selling updates sale time, sell price, and profit as `sell_price - buy_price`. Surface Supabase errors to the UI.

- [ ] **Step 4: Run type/build verification**

Run: `npm run build`
Expected: repository code type-checks and the app builds.

### Task 4: Build the responsive app shell and navigation

**Files:**
- Create: `src/components/app-shell.tsx`
- Create: `src/components/sidebar.tsx`
- Create: `src/components/bottom-nav.tsx`
- Create: `src/components/ui.tsx`
- Modify: `src/app/page.tsx`, `src/app/globals.css`

**Interfaces:**
- Produces `AppShell` with tab state for `'home' | 'work' | 'resale'`, desktop sidebar, mobile bottom nav, shared `Card`, `Button`, `AmountText`, `EmptyState`, and modal/sheet primitives.

- [ ] **Step 1: Implement the shell and fixed navigation order**

Use Lucide icons and labels Главная, Работа, Перепродажа in that exact order. Show sidebar at desktop widths and bottom navigation with safe-area padding at mobile widths.

- [ ] **Step 2: Implement shared visual primitives**

Create consistent white 22px cards, gradient primary cards, action buttons, positive/negative amount text, loading state, empty state, and error notice components.

- [ ] **Step 3: Add motion to key transitions**

Use Framer Motion for tab content entry and list/card appearance without making timers or forms dependent on animation.

- [ ] **Step 4: Verify responsive layout locally**

Run: `npm run build`
Expected: shell compiles with no type errors and no missing CSS classes.

### Task 5: Implement dashboard, work shifts, and resales

**Files:**
- Create: `src/components/home-view.tsx`
- Create: `src/components/work-view.tsx`
- Create: `src/components/resale-view.tsx`
- Create: `src/components/amount-input.tsx`
- Modify: `src/components/app-shell.tsx`

**Interfaces:**
- Consumes repository operations from Task 3 and shell primitives from Task 4.
- Produces complete interactive flows for all three tabs, including live active-shift timer and form validation.

- [ ] **Step 1: Implement the shared game amount input**

Display the raw user-friendly value while editing, accept `к`/`кк`, validate on submit through `parseGameAmount`, and show a concise Russian error for invalid/empty values.

- [ ] **Step 2: Implement Главная**

Calculate and render today, week, and all-time profit cards; average daily profit; average hourly profit from completed shifts; and a combined recent list of completed shifts/resales with green/red signed amounts.

- [ ] **Step 3: Implement Работа**

When idle, show a start form with current time default, starting balance, and optional job type among ТК, Водолаз, Инкассатор, Стройка, Другое. When active, show live elapsed time, start balance, job type, and finish form for end balance. After finish, show signed profit and hourly income. Render completed history.

- [ ] **Step 4: Implement Перепродажа**

Show new purchase form with item name and buy price, active inventory cards with a sell action that asks only for sale price, signed result after sale, and resale history.

- [ ] **Step 5: Add refresh and active-record synchronization**

Load data on mount, refresh on window focus and after every mutation, and subscribe to relevant Supabase changes when the client supports it. Ensure an active shift is recovered from the database after a reload and only one active shift is offered at a time.

- [ ] **Step 6: Run the production build**

Run: `npm run build`
Expected: all views compile and the production build succeeds.

### Task 6: Final verification and local launch

**Files:**
- Modify: `README.md`
- Create: `docs/supabase-setup.md`

**Interfaces:**
- Produces setup instructions with the SQL path, environment variable names, and local launch command.

- [ ] **Step 1: Document Supabase setup and local usage**

Explain that the user should run `supabase/schema.sql` in Supabase SQL Editor, confirm the two `.env.local` variables, and use `npm run dev`.

- [ ] **Step 2: Run the final checks**

Run: `npm test -- --runInBand`
Expected: all utility tests pass.

Run: `npm run build`
Expected: production build passes.

- [ ] **Step 3: Start the development server**

Run: `npm run dev`
Expected: Next.js serves the app locally and prints the local URL.

- [ ] **Step 4: Report the deliverables**

Provide the local URL, SQL file path, environment file status, and any limitation that depends on the user running the SQL schema in Supabase.
