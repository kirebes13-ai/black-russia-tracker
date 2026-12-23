# Cross-device sync verification checklist

This checklist covers the external steps that cannot be completed by the static app build alone.

## 1. Apply the Realtime publication migration

In the project Supabase SQL Editor, run the contents of [`../../supabase/realtime.sql`](../../supabase/realtime.sql) once.

Verify the publication contains all three tables:

```sql
select pubname, schemaname, tablename
from pg_publication_tables
where pubname = 'supabase_realtime'
  and schemaname = 'public'
  and tablename in ('shifts', 'resales', 'goals')
order by tablename;
```

Expected rows: `goals`, `resales`, and `shifts`.

The repository contains the migration, but this workspace has not applied it to a Supabase project.

## 2. Publish the static application

After the migration is applied:

```bash
npm test
npm run build
git push origin feat/reliable-cross-device-sync
```

The build output is a static export. Publishing and the resulting public URL must be recorded after the push succeeds.

## 3. Verify two clients

Open the published application on a phone and a computer using the same shared-data configuration.

- Start a shift on the computer; confirm it appears on the phone after the Realtime event.
- Finish the shift on the computer; confirm the phone shows it completed.
- Delete a completed shift on the phone; confirm it disappears on the computer.
- Create a resale while briefly offline; restore connectivity and confirm exactly one record appears after queue replay.
- Reload while a mutation is queued; confirm the queue is attempted after reload.
- Disconnect and reconnect; confirm the indicator moves through reconnecting or fallback polling and returns to `Синхронизация включена` after recovery.

## 4. Check Russian mobile connectivity

Repeat the two-client checks over mobile internet in Russia without a VPN. Record whether direct Supabase Realtime WebSocket traffic connects. If WebSocket traffic is unavailable, the application should show `Резервное обновление` and continue visible polling; do not report Realtime as working on that network.

## Current repository verification

- Automated tests: PASS (`9` files, `36` tests).
- Static production build: PASS.
- Supabase SQL migration: not applied from this workspace.
- Public deployment: not performed.
- Phone/PC test: not performed.
- Russian mobile network test: not performed.
