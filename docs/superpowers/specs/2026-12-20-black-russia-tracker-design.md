# Black Russia Earnings Tracker — Design

## Intent

Build a bright, modern PWA for one player to track earnings from work shifts and resales in Black Russia. The app should be comfortable on desktop and on iPhone when added to the Home Screen, with reliable cross-device persistence through Supabase.

## Goals

- Show profit for today, this week, and all time.
- Track an active shift with start balance, start time, work type, live duration, and cross-device persistence.
- Complete shifts with an end balance and calculate profit and hourly income.
- Track resale purchases and sales with automatic profit/loss.
- Parse game-style amounts such as `45к`, `1.5кк`, and ordinary numbers.
- Provide a responsive desktop sidebar and iPhone bottom navigation in the order Главная, Работа, Перепродажа.
- Provide PWA manifest and Apple Home Screen metadata.
- Provide SQL for `shifts` and `resales` with access policies suitable for the first personal version.

## Non-goals

- User accounts, login, multi-user sharing, or authorization UI in the first version.
- Offline-first conflict resolution or background sync.
- Charts or advanced reporting beyond the requested KPI cards and averages.

## Anti-goals

- A dark or dense admin dashboard aesthetic.
- Ambiguous result colors: positive and negative results must remain visually distinct.
- Losing an active shift when a second device or browser is opened.

## Constraints

- Next.js App Router with TypeScript.
- Tailwind CSS, Lucide React, Framer Motion, and `@supabase/supabase-js`.
- Supabase environment variables are `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`.
- Light background `#F4F6FA`, white elevated cards, 22px radius, soft shadows, and bright gradients for primary cards.
- Positive values use green and a `+` sign; negative values use red and a `-` sign.
- Main navigation order is fixed: Главная, Работа, Перепродажа.

## Approaches

1. Supabase as the source of truth: selected. It directly satisfies cross-device persistence and keeps the first version straightforward.
2. Supabase plus a local cache: deferred. It improves resilience but introduces sync conflict handling that is outside this first release.
3. localStorage first with later sync: rejected. It does not meet the active-shift cross-device requirement reliably.

## Product design

The app uses one responsive shell. Desktop shows a fixed left navigation rail with the app identity and three tabs. Small screens show the same tabs in a fixed bottom navigation bar with safe-area padding. The content area has a soft gray background and generous spacing.

Главная shows a greeting/header, three primary gradient KPI cards for today, week, and all-time profit, two white analytics cards for average daily and hourly profit, and a recent activity list combining completed shifts and completed resales.

Работа shows a prominent start-shift action when idle. Starting a shift writes a row immediately with the current timestamp, starting balance, and optional job type. While active, the row is shown as a highlighted card with a live client timer. Completing it requests the ending balance, updates the row with an end timestamp and calculated profit, then shows hourly income. Completed shifts appear below the active card.

Перепродажа shows a new-purchase action and active inventory cards. Creating a purchase writes an open resale row with item name, purchase amount, and purchase timestamp. Selling an item requests only the sale amount, updates the row with sale timestamp and calculated profit, and moves it to history.

All amounts are stored as integer rubles. Parsing accepts `к` as thousand and `кк` as million, including decimal prefixes. Formatting uses Russian locale and the ruble symbol.

## Data model

`shifts`: `id`, `started_at`, `ended_at`, `start_balance`, `end_balance`, `profit`, `job_type`, `created_at`.

`resales`: `id`, `item_name`, `bought_at`, `sold_at`, `buy_price`, `sell_price`, `profit`, `created_at`.

The UI uses Supabase browser queries and realtime subscription or periodic refresh for active shift visibility. Database policies are included in `supabase/schema.sql` and permit the first version's public client to read and mutate rows.

## Open implementation calls

- Use a single client-side dashboard shell for fast tab switching and shared data loading.
- Use optimistic local state only for immediate feedback, followed by Supabase writes and reloads.
- Keep all database date values in ISO timestamps and calculate periods in the browser using the local day/week boundaries.
- Use a modal or inline sheet for start, finish, purchase, and sale forms so the primary screens remain uncluttered.
