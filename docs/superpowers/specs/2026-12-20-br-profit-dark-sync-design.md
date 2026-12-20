# BR Profit premium dark mode and reliable sync

## Intent

Give BR Profit a distinctive premium dark interface for desktop and iPhone while preserving the current shift tracking, resale tracking, goal, chart, and amount parser behavior. Make cross-device updates feel immediate after iOS wake, app return, or edits from another device.

## Goals

- Use a velvet-black canvas (`#07090F`) with restrained atmospheric light.
- Use graphite glass surfaces (`#111522`, `#151A2B`) with translucent borders and deep shadows.
- Make the main goal card the visual signature with layered indigo, electric blue, teal, and violet glow.
- Keep positive amounts emerald/lime and negative amounts neon coral.
- Add sync state and manual refresh controls to the app header.
- Refresh on initial load, Supabase Realtime changes, `visibilitychange`, `focus`, `pageshow`, and every 15 seconds while the document is visible.
- Add confirmed deletion for completed shifts and completed resales.
- Update browser and iPhone metadata and regenerate the dark BR monogram icons.
- Keep the existing data model, parser behavior, calculations, active shift timer, and static GitHub Pages deployment.

## Non-goals

- No authentication or multi-user access model changes.
- No migration away from Supabase or the current App Router structure.
- No changes to the meaning of profit, goal progress, period calculations, or amount parsing.
- No new third-party UI, chart, or synchronization dependency.

## Anti-goals

- Do not turn every element into a glowing gradient.
- Do not hide sync failures behind a permanently green status.
- Do not delete records without an explicit browser confirmation.
- Do not make the active timer depend on polling or server round trips.

## Constraints

- The installed Next.js version has project-specific breaking changes; follow the guides in `node_modules/next/dist/docs/`.
- GitHub Pages uses the repository base path at build time.
- Existing untracked `Текстовый документ.bat` is unrelated and must remain untouched and uncommitted.
- The current Supabase schema uses public client access, so deletion methods must follow the existing repository pattern.

## Approaches

1. **Targeted current-architecture enhancement (selected).** Extend `AppShell`, the existing repository, UI primitives, and three views. This keeps the active timer and current data flow stable while addressing every requested behavior.
2. **Dedicated synchronization hook.** Cleaner isolation for sync behavior, but adds an abstraction layer to a small app and does not materially reduce implementation risk for this change.
3. **Full data/UI rewrite.** Offers maximum freedom but creates unnecessary risk to proven parsing, calculations, and static deployment.

The selected approach fits because the requested behavior is cross-cutting but the existing architecture already has one shared refresh entry point and three focused views.

## Design

### Visual system

- Canvas: `#07090F`; atmospheric radial light near the upper content edge.
- Surfaces: `#111522` and `#151A2B`; 1px `rgba(255,255,255,.08)` borders; layered black shadows.
- Text: soft white for primary content, cool slate for supporting text.
- Accent: electric indigo, blue, teal, and violet reserved for the goal widget and active navigation.
- Profit: `#10B981` / `#34D399`; loss: `#F43F5E`.
- Typography: retain the system stack for native iOS feel, with stronger tracking and hierarchy rather than adding a font dependency.

Desktop composition:

```text
┌───────────────┐  ┌───────────────────────────────────────────────┐
│ BR Profit     │  │ greeting / page title          sync status ↻  │
│ navigation    │  ├───────────────────────────────────────────────┤
│               │  │                 main goal                     │
│ quiet side    │  │             neon signal widget                │
│ note          │  ├────────────┬────────────┬─────────────────────┤
│               │  │ today      │ week       │ all time            │
└───────────────┘  ├───────────────────────────────────────────────┤
                    │ chart / averages / recent activity           │
                    └───────────────────────────────────────────────┘
```

Mobile keeps the content left aligned, makes the header sync control compact, uses full-width goal and action cards, and preserves a glass bottom navigation above the safe-area inset.

### Synchronization

`AppShell` remains the single owner of tracker data. A guarded refresh function prevents overlapping requests, records `syncing`, `synced`, and `error` states, and stores the last successful refresh time. Event listeners call the same refresh function. The interval only runs when `document.visibilityState === 'visible'`; it is cleared on unmount. Realtime subscriptions continue for all three tables.

The status indicator shows a pulsing green dot and “Синхронизировано” after a successful load, a blue/indigo progress state while loading, and a coral error state with a retry affordance when loading fails. The manual button always invokes the same guarded refresh.

### Deletion

The history row for a completed shift or sold resale gets a compact destructive icon button with an accessible label. Clicking it calls `window.confirm` with the record type, then a repository delete method. The list refreshes after successful deletion and reports a clear error if deletion fails. Active shifts and active resale listings are unchanged.

### PWA assets

Use one dark SVG source with a bright `BR` monogram and layered glow. Generate 180px Apple and 512px PNG derivatives from the same visual. Set metadata `themeColor` to the dark canvas and `appleWebApp.statusBarStyle` to `black-translucent`; keep all URLs base-path aware.

## Acceptance criteria

- Existing shift, resale, goal, chart, and amount parsing flows behave as before.
- Completed shifts and sold resales can be deleted only after confirmation.
- Realtime and browser lifecycle events refresh all three tables.
- Visible tabs poll every 15 seconds; hidden tabs do not poll.
- Manual refresh and failed refresh states are visible and usable.
- `npm test` passes.
- `GITHUB_PAGES=true npm run build` passes and emits all PWA assets.
- The unrelated untracked batch file is not included in the commit.
