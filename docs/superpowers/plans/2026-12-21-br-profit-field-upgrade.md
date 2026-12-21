# BR Profit Field Upgrade Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Ship a premium dark BR Profit dashboard with category-aware income and goals, fast formatted shift input, LTE-safe cached Supabase access, and an optional Yandex proxy.

**Architecture:** Extend the existing App Router client dashboard and Supabase repository. Put pure currency and earning-pace calculations in `src/lib/amounts.ts` and `src/lib/periods.ts`, render them in existing Home/Work/goal components, bound all repository requests and cache successful snapshots in `repository.ts`, and add a fixed-upstream deployable function under `yandex-proxy/`.

**Tech Stack:** Next.js 16.5.3 App Router static export, TypeScript, React, Tailwind CSS, Lucide, Supabase JS, Vitest, GitHub Actions, Yandex Cloud Functions Node.js handler.

**Spec:** `docs/superpowers/specs/2026-12-21-br-profit-field-upgrade-design.md`

## Global Constraints

- Keep the current Next.js 16.5.3 static export and do not add dependencies.
- Store amounts as integer rubles; preserve shorthand including `45к` and `1.5кк`.
- Use work categories `ТК`, `Водолаз`, `Инкассатор`, `Стройка`, `Другое`; `Все` is a filter only.
- Every repository database request has a 5,000 ms deadline and uses timeout message `Нет ответа от сервера (проверь сеть или VPN)`.
- Render last successful data from localStorage while fresh Supabase reads run; only successful reads replace the cache.
- Use coal `#090B0E`, graphite `#15191B`, brass `#D8A85F`, warm ivory `#F2EBDD`, jade `#55D6A0`, coral `#FF6D67`; avoid cold-blue gradients and generic gray KPI cards.
- Use Supabase URL `process.env.NEXT_PUBLIC_SUPABASE_PROXY_URL || process.env.NEXT_PUBLIC_SUPABASE_URL`; GitHub Pages receives `vars.NEXT_PUBLIC_SUPABASE_PROXY_URL`.
- Do not alter the untracked `Текстовый документ.bat`; do not deploy Yandex infrastructure or run the SQL remotely.

## Review Focus

- A timeout after an aborted/ignored request must release the UI and preserve a readable network error — test the timeout wrapper with a request that never settles.
- Failed refresh with a prior snapshot must keep showing the cached data — test cache reads/writes and the error path.
- Typing partial decimals or shorthand (`1.`, `45к`, `1.5кк`) must not corrupt input — test parse/format helpers.
- A signed loss larger than the current shift balance must not create an invalid negative end balance — test validation in the finish flow/helper.
- A deadline on the current date and a category with no completed shifts must not produce infinite/NaN daily rate or farm time — test pace and empty-category stats.

---

### Task 1: Ruble input and analytics foundations

**Files:**
- Modify: `src/lib/amounts.ts`
- Modify: `src/lib/periods.ts`
- Test: `tests/amounts.test.ts`
- Test: `tests/periods.test.ts`

**Interfaces:**
- Produces `formatAmountInput(value: string): string`, `parseSignedGameAmount(value: string): number | null`, `hourlyProfitStats(shifts: Shift[], jobType: JobType | 'Все'): { average: number; count: number }`.
- Existing `parseGameAmount`, `averageHourlyProfit`, and `clampGoalProgress` remain available.

- [ ] **Step 1: Add failing tests** for integer grouping (`267354` → `267 354`, `15000000` → `15 000 000`), preservation of partial decimal and shorthand, signed `120к`/`-30к`, category-specific weighted average/count, and exclusion of active/zero-duration shifts.
- [ ] **Step 2: Run `npm test -- --run tests/amounts.test.ts tests/periods.test.ts`** and verify the new assertions fail.
- [ ] **Step 3: Implement helpers** while keeping the unsigned amount parser's existing non-negative contract.
- [ ] **Step 4: Run `npm test -- --run tests/amounts.test.ts tests/periods.test.ts`** and verify all assertions pass.

### Task 2: Persist richer goals and calculate target pace

**Files:**
- Modify: `src/lib/types.ts`
- Modify: `src/lib/repository.ts`
- Modify: `src/lib/periods.ts`
- Modify: `supabase/schema.sql`
- Create: `tests/goals.test.ts`

**Interfaces:**
- `Goal` adds `category: GoalCategory`, `initial_balance: number`, `deadline: string | null`; `GoalCategory` is `'Машина' | 'Бизнес' | 'Дом' | 'Скин / Аксы' | 'Другое'`.
- `saveGoal(input: { name: string; category: GoalCategory; initialBalance: number; targetAmount: number; deadline: string | null }): Promise<Goal>` persists all fields.
- Pure goal helpers return progress from initial balance plus net profit, remaining amount, calendar days until deadline (minimum one day when due today), and required amount/day.

- [ ] **Step 1: Add failing goal calculation tests** for initial balance + negative net profit, clamped progress, no deadline, future deadline, due today, and zero remaining.
- [ ] **Step 2: Run `npm test -- --run tests/goals.test.ts`** and verify expected missing helpers/failures.
- [ ] **Step 3: Extend goal types, persistence, and schema**; add `category`, `initial_balance`, and `deadline` with defaults to `supabase/schema.sql` and have save updates/inserts include every field.
- [ ] **Step 4: Implement pure goal pace helpers** with local calendar-date arithmetic and no division by zero.
- [ ] **Step 5: Run `npm test -- --run tests/goals.test.ts`** and verify it passes.

### Task 3: Goal editor and Home category analytics

**Files:**
- Modify: `src/components/goal-editor.tsx`
- Modify: `src/components/home-view.tsx`
- Modify: `src/components/ui.tsx` only if a shared UI primitive needs a focused change.

**Interfaces:**
- Consumes Task 1 `hourlyProfitStats` and Task 2 `GoalCategory`, goal pace helpers, and expanded `saveGoal` signature.
- Home state uses work filter `JobType | 'Все'` and displays completed shift count for the selected category.
- Goal editor accepts/saves category, name, initial balance, target amount, optional `input type="date"` deadline.

- [ ] **Step 1: Add the category filter and hourly shift count** to the Home hourly-profit card; use compact horizontally scrollable controls on narrow screens.
- [ ] **Step 2: Add category badge, initial balance, remaining amount, deadline/day count, and required rubles/day** to the goal panel; calculate current capital as initial balance plus all-time net profit.
- [ ] **Step 3: Add a goal work-category filter and farm estimate** using the selected category's average hourly profit; show `Закрой 1 смену в этой категории для расчёта времени` when count is zero.
- [ ] **Step 4: Expand GoalEditor** with the five goal categories and required fields, using AmountInput for both numeric goal amounts.
- [ ] **Step 5: Type-check with `npx tsc --noEmit`** and verify no UI/type errors.

### Task 4: Live amount formatting and one-handed shift completion

**Files:**
- Modify: `src/components/amount-input.tsx`
- Modify: `src/components/work-view.tsx`
- Modify: `src/lib/repository.ts` only if end-balance validation is shared there.
- Test: `tests/amounts.test.ts` and `tests/periods.test.ts` (as relevant)

**Interfaces:**
- `AmountInput` gains optional `allowNegative?: boolean`, formats grouping on input, and leaves shorthand/partial decimal strings editable.
- Work finish mode is `'balance' | 'profit'`; quick adjustment buttons alter the displayed ending balance, while signed profit is added to the active shift's starting balance.

- [ ] **Step 1: Test signed input parsing and formatted input cases** through Task 1 tests, adding coverage for a leading minus and separators if missing.
- [ ] **Step 2: Apply live grouping** in AmountInput without formatting shorthand (`к`/`кк`) or breaking decimal entry.
- [ ] **Step 3: Prefill start balance** from the most recent completed shift's `end_balance` and display formatted digits.
- [ ] **Step 4: Add the two finish modes** and the five quick buttons (`+45к`, `+100к`, `+250к`, `+500к`, `-50к`); prevent a negative ending balance when applying signed profit.
- [ ] **Step 5: Show signed green/red results** and retain a clear validation message for invalid/negative resulting balance.
- [ ] **Step 6: Run `npx tsc --noEmit && npm test`** and verify both pass.

### Task 5: Bounded repository requests, local cache, and Yandex proxy

**Files:**
- Modify: `src/lib/repository.ts`
- Modify: `src/lib/supabase.ts`
- Modify: `src/components/app-shell.tsx`
- Modify: `.github/workflows/deploy.yml`
- Create: `yandex-proxy/index.js`
- Create: `yandex-proxy/README.md`
- Test: `tests/repository.test.ts` (pure timeout/cache helpers where feasible)

**Interfaces:**
- Repository exports `loadCachedTrackerData(): TrackerData | null`; browser cache key is versioned and snapshots are written only after successful remote reads.
- Every database query uses a request helper that attaches an `AbortController` signal and races a 5,000 ms deadline; timeout errors use the exact specified Russian copy.
- `supabase.ts` chooses proxy URL before the direct Supabase URL.
- Yandex `exports.handler(event)` proxies only to `https://supabase.co`, handles OPTIONS/CORS, preserves query/body and `apikey`/`Authorization` headers, and strips hop-by-hop/host headers.

- [ ] **Step 1: Add failing tests** for a never-settling request timing out, quick completion, safe cache parse, and corrupted cache returning `null`.
- [ ] **Step 2: Run `npm test -- --run tests/repository.test.ts`** and verify failures.
- [ ] **Step 3: Implement the request timeout helper** with an abort signal plus hard race fallback, and route every select/insert/update/delete in repository through it.
- [ ] **Step 4: Implement the versioned local cache** and hydrate AppShell from cached data before the first network refresh; leave existing data visible when refresh fails.
- [ ] **Step 5: Select the optional proxy URL** and add GitHub Actions environment variable `NEXT_PUBLIC_SUPABASE_PROXY_URL: ${{ vars.NEXT_PUBLIC_SUPABASE_PROXY_URL }}`.
- [ ] **Step 6: Create fixed-upstream Yandex handler and concise deployment README**, including the Cloud Functions HTTP entry point and the URL form to set as the GitHub variable; do not include secrets or provision infrastructure.
- [ ] **Step 7: Run `npx tsc --noEmit && npm test`** and verify all checks pass.

### Task 6: Distinctive dark visual system, final verification and delivery

**Files:**
- Modify: `src/app/globals.css`
- Modify: `src/app/layout.tsx` if metadata theme color needs to follow the palette.
- Modify: Home/Work components from Tasks 3–4 as required for visual hierarchy.

- [ ] **Step 1: Apply the coal/graphite/brass/ivory palette** to the main goal, all views, inputs, button states, modal, and navigation; remove remaining cold-blue gradients and generic KPI-card treatments.
- [ ] **Step 2: Check responsive layout, touch target sizes, focus visibility, reduced-motion behavior, and readable contrast** across existing screens.
- [ ] **Step 3: Run `npm test`** and verify Vitest passes.
- [ ] **Step 4: Run `GITHUB_PAGES=true npm run build`** and verify the static export completes.
- [ ] **Step 5: Review `git diff --check`, `git status --short`, and the complete diff**; ensure the pre-existing untracked batch file is untouched and excluded.
- [ ] **Step 6: Commit all intended application, tests, docs, schema, and workflow changes** with a descriptive commit message and required attribution line.
- [ ] **Step 7: Push the requested `main` branch** and report the commit hash, push result, tests/build, and SQL migration snippet.

## Self-review

- All six requested feature groups map to Tasks 1–6; migration SQL is included in Task 2 and printed in the final delivery.
- Proxy URL fallback and workflow wiring are in Task 5; UI hierarchy and palette are explicitly covered in Task 6.
- Tests cover numeric edge cases, category counts, goal deadlines, abort fallback, and cache corruption; static export and complete diff are checked before the explicit requested push.
- Existing branch is `main`; the unrelated untracked batch file stays untouched and unstaged.
