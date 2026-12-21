# BR Profit Field Upgrade — Design

## Intent

Make BR Profit a distinctive, dependable dark financial tracker for a player using it on desktop and iPhone, including one-handed shift entry, transparent category-based earning pace, goal deadlines, and quick recovery on unreliable LTE. The requested six features are treated as one coordinated release because the goal/work calculations depend on shared amount parsing, shift data, and sync behavior.

## Goals

- Replace the generic cold-blue presentation with a premium charcoal, warm ivory, and brass identity; reserve saturated green/red for profit/loss.
- Filter average hourly profit on Home by `Все`, `ТК`, `Водолаз`, `Инкассатор`, `Стройка`, and `Другое`, and display the number of completed shifts counted.
- Extend the personal goal with category, title, initial balance, target cost, optional deadline, net-profit progress, remaining daily pace, and work-category farm-time estimate.
- Group every three digits live in amount fields while preserving shorthand input including `45к` and `1.5кк`.
- Make starting and finishing shifts fast on iPhone, with last ending balance prefilled, quick +/- balance adjustments, and a signed-profit entry mode.
- Bound every repository database request to 5 seconds, show a clear network/VPN timeout, and render the last successful browser-local snapshot while refreshing.
- Allow Supabase requests to use an optional Yandex Cloud Function proxy while retaining the direct URL fallback; provide deployable proxy source and document the goal migration SQL.

## Non-goals

- Offline writes, merge/conflict resolution, credentials or user accounts, or an outbox queue.
- Deploying or configuring Yandex Cloud infrastructure on the user's behalf.
- Changing the existing static GitHub Pages deployment model or adding dependencies.
- A broad rewrite of the existing application shell or chart.

## Anti-goals

- Cold-blue gradient hero or generic gray KPI cards.
- A save/loading state that can remain blocked indefinitely.
- Changing/shipping the unrelated untracked `Текстовый документ.bat` file.
- Committing or pushing build artifacts or secrets.

## Constraints

- Keep the current Next.js 16.5.3 App Router static export, TypeScript, React, Tailwind CSS, Lucide, and Supabase JS client; do not add dependencies.
- Keep ruble values as integer rubles and preserve Russian shorthand parsing.
- The five work categories remain `ТК`, `Водолаз`, `Инкассатор`, `Стройка`, `Другое`; `Все` is a filter, not a stored job type.
- Set a hard 5,000 ms deadline on every repository select, insert, update, and delete request. Timeout copy: `Нет ответа от сервера (проверь сеть или VPN)`.
- Keep the Supabase public URL fallback as `NEXT_PUBLIC_SUPABASE_PROXY_URL || NEXT_PUBLIC_SUPABASE_URL` and pass the proxy URL through GitHub Actions variable `vars.NEXT_PUBLIC_SUPABASE_PROXY_URL`.
- Cache the last successfully loaded tracker snapshot in localStorage; cached data is display-only, while Supabase remains authoritative.
- Use 4–6 named colors: coal `#090B0E`, graphite `#15191B`, brass `#D8A85F`, warm ivory `#F2EBDD`, jade `#55D6A0`, coral `#FF6D67`. Use a native system sans for clear Russian text and large, tabular-looking figures; left-align content and keep touch targets generous.
- Preserve green `+` and red `-` result cues. Respect visible focus and reduced-motion behavior.

## Approaches

1. **Extend existing client app and repository (selected).** Keep the current component and Supabase boundaries, add category-aware selectors/calculations, extend goal persistence, put deadlines and cache/timeout handling in the repository, and adjust existing UI/styles. This preserves the static deployment and minimizes migration risk.
2. **Replace the app with an offline-first data layer.** This would require queued mutations and conflict resolution across devices; it exceeds the request and makes a personal deployment less predictable.
3. **Move reads/writes behind a Next.js server proxy.** The project is a static GitHub Pages export without a server runtime. A fixed-origin optional Yandex function is the compatible proxy boundary; application CRUD remains directly through the existing client.

## Product design

Home leads with a dark, warm-brass goal panel rather than a neon gradient. Below, three profit summaries remain visually quiet; the hourly card gains a compact, horizontally scrollable category switch and a visible completed-shift count. The goal panel shows a category glyph/badge, current capital (`initial_balance + all-time net profit`), progress toward target, remaining amount, deadline/day count, daily required amount, and a compact job filter with estimated hours/minutes per day. If that job has no valid completed shifts, it points the user to close one.

Work retains its active-shift timer and history. Starting a shift pre-populates the last completed ending balance, while finishing opens two explicit modes: ending balance with large `+45к`, `+100к`, `+250к`, `+500к`, `-50к` controls, or signed net profit/loss which is added to the starting balance. Amount inputs group plain integer digits as the user types, but leave shorthand/decimal input intact until it can be parsed.

The repository applies per-request `AbortController` signals and a 5-second race deadline. A versioned localStorage snapshot is read on startup before requesting fresh data; successful fresh reads replace it. A stale snapshot remains usable when LTE is down, with a visible sync error rather than a blocking empty screen. The optional Yandex function is a fixed-host (`https://supabase.co`) HTTP proxy with CORS preflight support and forwarded request auth headers; it is not an arbitrary open proxy.

## Data model and SQL

Extend `Goal` with `category`, `initial_balance`, and nullable `deadline`; persist all of them in Supabase. Migration snippet:

```sql
ALTER TABLE public.goals
  ADD COLUMN IF NOT EXISTS category text NOT NULL DEFAULT 'Другое',
  ADD COLUMN IF NOT EXISTS initial_balance bigint NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS deadline date;
```

Update `supabase/schema.sql` for fresh installs with the same columns and compatible defaults. Do not execute any remote migration.

## Validation

Add unit tests for grouping/parsing, category-filtered hourly calculations and shift counts, signed profit, goal daily pace, and deadline/farm estimates where pure calculation helpers support them. Run `npm test` and `GITHUB_PAGES=true npm run build`. Inspect changed files and the final Git diff; commit the requested implementation and push `main` only after both checks succeed. Keep the existing untracked batch file untouched and out of the commit.
