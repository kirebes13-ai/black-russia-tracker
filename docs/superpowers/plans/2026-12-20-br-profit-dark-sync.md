# BR Profit premium dark mode and reliable sync Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Apply the approved premium dark BR Profit redesign, strengthen cross-device synchronization, add safe deletion of completed records, and ship updated PWA metadata/assets without changing tracker calculations.

**Architecture:** Keep `AppShell` as the shared data owner and refresh entry point. Extend the existing repository with deletion methods, use existing UI primitives and views with a new dark token layer, and keep Realtime plus browser lifecycle refreshes in the shell. Generate both PNG icons from the updated SVG source.

**Tech Stack:** Next.js App Router, React, TypeScript, Tailwind CSS v4, lucide-react, Supabase JS, Vitest, static GitHub Pages export.

**Spec:** `docs/superpowers/specs/2026-12-20-br-profit-dark-sync-design.md`

## Global Constraints

- Preserve current shift tracking, resale tracking, goal, chart, calculations, active timer, and amount parser behavior.
- Canvas is `#07090F`; surfaces are `#111522` and `#151A2B`; profit is `#10B981` / `#34D399`; loss is `#F43F5E`.
- Refresh on initial load, Realtime changes, `visibilitychange`, `focus`, `pageshow`, and every 15 seconds while visible.
- Do not add a synchronization, chart, or UI dependency.
- Deletion requires explicit browser confirmation and only applies to completed shifts and sold resales.
- Keep GitHub Pages base-path handling and leave `Текстовый документ.bat` untracked.

## Review Focus

- A tab hidden during the polling interval must not keep issuing requests; test the visibility guard in the shell or inspect it during review.
- Rapid lifecycle events must not create overlapping loads; test the refresh lock/queue behavior owned by `AppShell`.
- A failed refresh must not claim synchronization succeeded; test error status and retry behavior.
- Deletion must never target an active shift or unsold resale; test repository/view filtering and confirmation paths.
- GitHub Pages asset URLs must remain base-path aware; verify the static build output contains all icons and manifest references.

---

### Task 1: Repository deletion operations

**Files:**
- Modify: `src/lib/repository.ts`
- Modify: `src/lib/supabase.ts` only if the existing client types require no change (otherwise leave untouched)

**Interfaces:**
- Produces `deleteShift(id: string): Promise<void>` and `deleteResale(id: string): Promise<void>`.
- Each method uses a Supabase `delete().eq('id', id)` query, throws returned errors, and does not alter calculation or insert/update methods.

- [ ] **Step 1: Implement `deleteShift` and `deleteResale`**

Add the two typed repository functions after the existing mutation methods. They must throw Supabase errors so callers can surface a failed deletion.

- [ ] **Step 2: Run the existing unit suite**

Run: `npm test`
Expected: existing amount and period tests pass.

- [ ] **Step 3: Commit the repository change**

```bash
git add src/lib/repository.ts
git commit -m "feat: add tracker record deletion"
```

### Task 2: Dark visual system and shared UI primitives

**Files:**
- Modify: `src/app/globals.css`
- Modify: `src/components/ui.tsx`

**Interfaces:**
- Existing `Card`, `Button`, `AmountText`, `Modal`, and `EmptyState` signatures remain compatible with current callers.
- CSS classes `.card`, `.goal-hero`, `.glass-button`, `.progress-ring`, `.progress-fill`, and `.safe-bottom` remain available.

- [ ] **Step 1: Replace light tokens with the approved dark token layer**

Set the global canvas, text, border, surface, glow, focus, card, modal, and navigation styles to the approved values. Preserve reduced-motion handling and safe-area support. Keep the goal widget as the single strongest glow treatment.

- [ ] **Step 2: Update shared primitives to dark-compatible classes**

Change shared button variants, amount tones, modal surface/backdrop, and empty state surface/text to use the dark token classes/values. Keep all existing props and behavior.

- [ ] **Step 3: Run type checking through the production build**

Run: `GITHUB_PAGES=true npm run build`
Expected: build may still fail on view references until Task 3; if it does, record the failure and continue with the planned view updates before rerunning.

### Task 3: Convert shell and navigation to premium dark mode with sync status

**Files:**
- Modify: `src/components/app-shell.tsx`
- Modify: `src/components/sidebar.tsx`

**Interfaces:**
- `AppShell` remains the data owner and passes `onRefresh` to views.
- Add a `SyncStatus` type of `'syncing' | 'synced' | 'error'` locally or in a small shared module; no public API change is required.

- [ ] **Step 1: Add guarded refresh state and lifecycle refreshes**

Track sync status and last successful refresh. Keep one in-flight request at a time; a request arriving while loading should schedule one follow-up refresh after the current request. Register `focus`, `visibilitychange`, and `pageshow` listeners, a 15-second interval gated by `document.visibilityState === 'visible'`, and existing Supabase Realtime listeners for `shifts`, `resales`, and `goals`. Clean up every listener, interval, and channel on unmount.

- [ ] **Step 2: Add compact header sync controls**

Render a desktop/mobile-compatible status cluster in the page header area with green pulsing dot and `Синхронизировано` on success, progress text while syncing, coral error text on failure, last successful time when available, and a manual refresh button with accessible label. Keep the retry action usable when the initial load fails.

- [ ] **Step 3: Convert sidebar and mobile nav surfaces to dark glass**

Use the dark canvas, graphite sidebar, active indigo state, subtle borders, and safe-area glass bottom navigation while preserving all tab labels and callbacks.

### Task 4: Convert dashboard views and add confirmed deletion

**Files:**
- Modify: `src/components/home-view.tsx`
- Modify: `src/components/work-view.tsx`
- Modify: `src/components/resale-view.tsx`
- Modify: `src/components/goal-editor.tsx`
- Modify: `src/components/amount-input.tsx` only where needed for dark input styling

**Interfaces:**
- View props remain unchanged.
- `WorkView` calls `deleteShift` only for rows with `ended_at`.
- `ResaleView` calls `deleteResale` only for rows with `sold_at`.

- [ ] **Step 1: Convert HomeView to the dark composition**

Keep all calculations and chart data unchanged. Apply left-aligned dark typography, graphite cards, emerald/coral result tones, and the neon goal hero with glass controls. Add sync controls through the shell header rather than duplicating them in the view.

- [ ] **Step 2: Add completed shift deletion**

Add a compact accessible delete button to each completed shift row. On click, call `window.confirm`, invoke `deleteShift`, refresh on success, and show an actionable error on failure. Do not render the control on the active shift card.

- [ ] **Step 3: Add sold resale deletion**

Add the same confirmed deletion behavior to sold resale history rows. Do not render it for active listings.

- [ ] **Step 4: Convert WorkView, ResaleView, GoalEditor, and AmountInput styling**

Apply the shared dark tokens without changing form validation, parsing, modal flows, timer updates, or sale/finish calculations. Keep focus states visible and preserve responsive behavior.

- [ ] **Step 5: Run tests**

Run: `npm test`
Expected: all existing tests pass.

### Task 5: Update PWA metadata and generate icons

**Files:**
- Modify: `src/app/layout.tsx`
- Modify: `public/manifest.json`
- Modify: `public/icon.svg`
- Modify: `public/apple-touch-icon.png`
- Modify: `public/icon-512.png`

**Interfaces:**
- Metadata keeps the existing computed GitHub Pages `basePath`.
- Icon source is a dark glossy square with a bright `BR` monogram and restrained glow.

- [ ] **Step 1: Update metadata and manifest colors**

Set `themeColor` to `#07090F`, set `appleWebApp.statusBarStyle` to `'black-translucent'`, and update manifest background/theme colors and existing base-path-compatible icon entries.

- [ ] **Step 2: Replace the SVG icon source**

Create the approved dark BR monogram source with accessible label, dark graphite/black background, indigo-blue-teal glow, and high-contrast monogram.

- [ ] **Step 3: Generate PNG derivatives from the SVG**

Create exact 180x180 and 512x512 PNG assets matching the SVG visual using an available local image conversion tool; do not add a runtime dependency.

### Task 6: Full verification and ship

**Files:**
- Modify: only files required by verification fixes

- [ ] **Step 1: Run unit tests**

Run: `npm test`
Expected: PASS.

- [ ] **Step 2: Run the static GitHub Pages build**

Run: `GITHUB_PAGES=true npm run build`
Expected: PASS; output contains `manifest.json`, `icon.svg`, `apple-touch-icon.png`, and `icon-512.png` under the repository base path.

- [ ] **Step 3: Inspect the final diff and status**

Run: `git diff --check && git status --short && git diff --stat`
Expected: no whitespace errors; the unrelated `Текстовый документ.bat` remains untracked and is not staged.

- [ ] **Step 4: Commit all implementation changes**

```bash
git add docs/superpowers/specs/2026-12-20-br-profit-dark-sync-design.md docs/superpowers/plans/2026-12-20-br-profit-dark-sync.md src public
git commit -m "feat: add premium dark mode and reliable sync

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

- [ ] **Step 5: Push `main`**

Run: `git push origin main`
Expected: remote accepts the commit and GitHub Actions can deploy the static site.
