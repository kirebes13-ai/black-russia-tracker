# BR Profit v2.0 — Signal Blue Design

## Intent

Upgrade BR Profit into a bright, premium financial dashboard for a Black Russia player who checks progress on both iPhone and desktop. The main job is to make the next target and recent earnings instantly understandable, while keeping shift and resale workflows familiar.

## Goals

- Put a synchronized, editable primary goal at the top of Главная.
- Show a tactile 7-day profit chart with positive and negative day states and exact hover/tap values.
- Establish a distinctive Signal Blue visual identity with bright gradients, glass details, and restrained motion.
- Provide premium 180px and 512px app icons and basePath-safe PWA metadata.
- Preserve the existing shift, resale, navigation, static export, reduced-motion, and keyboard focus behavior.

## Non-goals

- Authentication, user profiles, or multi-user goal ownership.
- Offline conflict resolution or a new chart dependency.
- Replacing the existing shift and resale data model.

## Anti-goals

- Dark dashboard surfaces or black page backgrounds.
- Decorative animation that competes with the goal or profit values.
- A generic grid of indistinguishable cards.

## Constraints

- Keep Next.js App Router, TypeScript, Tailwind CSS, Lucide React, and Supabase.
- Store goal values as integer rubles in a `goals` table.
- Use Supabase browser queries and realtime for cross-device refresh.
- Use `GITHUB_PAGES=true` and `GITHUB_REPOSITORY` for basePath-aware assets.
- Keep all user-visible copy in Russian and amounts in Russian ruble formatting.

## Approach

Extend the existing client-side shell. Add a `Goal` type and goal repository operations, load the goal alongside shifts and resales, and subscribe to goal changes. Render the Home view as a goal-first composition with a CSS/SVG chart and a modal editor. Keep the chart dependency-free and use CSS transitions for the few interactions that need motion.

## Visual system

- Canvas: `#F5F8FF` with subtle blue atmospheric washes.
- Ink: `#13213D`; muted text: `#7E8CA8`; line: `#E5ECF7`.
- Signal gradient: `#241B78 → #326BFF → #19D7C2`.
- Positive: `#12B981`; negative: `#F06467`; warm accent: `#FFB84D`.
- Cards are white, softly elevated, and use varied hierarchy: the goal is luminous and layered, KPI cards are compact, analytics cards are quiet.
- Use the system iOS stack for fast native rendering and tabular numeric figures for money.

## Layout

```text
┌─────────────────────────────────────┐
│ BR Profit                    сегодня │
│                                     │
│ ┌─────────────────────────────────┐ │
│ │ Главная цель              ✎     │ │
│ │ BMW M5 F90                      │ │
│ │        ◉ 34%        5 100 000 ₽ │ │
│ │ Осталось 9 900 000 ₽            │ │
│ │ ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━ │ │
│ └─────────────────────────────────┘ │
│                                     │
│ ┌────────┐ ┌────────┐ ┌────────┐   │
│ │ сегодня│ │ неделя │ │ всего  │   │
│ └────────┘ └────────┘ └────────┘   │
│                                     │
│ Прибыль за 7 дней             ₽     │
│       ▂  ▅  ▃  █  ▆  ▄  ▇           │
│                                     │
│ Среднее в день      Среднее в час   │
└─────────────────────────────────────┘
```

Content is left aligned for labels and headings; chart values and goal progress use clear centered visual anchors. On small screens the layout is one column with safe-area spacing; desktop expands the chart and metric rows without changing reading order.

## Goal behavior

The app treats the first goal row as the personal active goal. Editing requires a non-empty name and a positive integer amount parsed by the existing game amount parser, including `15кк`. Saving upserts the row and refreshes the shell. Progress is all completed shift and resale profit, clamped to 0–100%; remaining amount is never negative.

## Chart behavior

The chart displays the seven local calendar days ending today. Completed shifts and sold resales are summed by local completion date. Positive bars use an emerald gradient, negative bars use coral, zero bars remain visible as a faint track, and a dashed average line is drawn from the seven-day arithmetic mean. Hover and focus expose an exact amount tooltip; on touch, the selected bar remains active until another bar is chosen.
