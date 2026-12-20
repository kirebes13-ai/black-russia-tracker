# Подключение Supabase

1. Откройте SQL Editor проекта Supabase.
2. Скопируйте содержимое [`supabase/schema.sql`](../supabase/schema.sql) и выполните его.
3. Перезапустите `npm run dev`, если сервер уже был запущен до создания `.env.local`.

Схема создает таблицы `shifts`, `resales` и `goals`, индексы, RLS-политики и права `anon`, необходимые приложению. Если таблицы `shifts` и `resales` уже созданы, можно выполнить отдельный скрипт [`supabase/goals.sql`](../supabase/goals.sql) для добавления синхронизируемой цели.
