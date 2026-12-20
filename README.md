# BR Profit

Личный PWA-трекер заработка в Black Russia: смены, перепродажи и аналитика.

## Запуск

```bash
npm install
npm run dev
```

Откройте `http://localhost:3000`. Для подключения данных откройте Supabase SQL Editor и выполните [`supabase/schema.sql`](./supabase/schema.sql). Переменные уже записаны в `.env.local`:

- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`
