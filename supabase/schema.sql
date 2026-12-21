create extension if not exists pgcrypto;
create table if not exists public.shifts (
  id uuid primary key default gen_random_uuid(),
  started_at timestamptz not null default now(),
  ended_at timestamptz,
  start_balance bigint not null check (start_balance >= 0),
  end_balance bigint check (end_balance >= 0),
  profit bigint,
  job_type text check (job_type in ('ТК','Водолаз','Инкассатор','Стройка','Другое')),
  created_at timestamptz not null default now()
);
create table if not exists public.resales (
  id uuid primary key default gen_random_uuid(),
  item_name text not null check (char_length(item_name) > 0),
  bought_at timestamptz not null default now(),
  sold_at timestamptz,
  buy_price bigint not null check (buy_price >= 0),
  sell_price bigint check (sell_price >= 0),
  profit bigint,
  created_at timestamptz not null default now()
);
create index if not exists shifts_started_idx on public.shifts (started_at desc);
create index if not exists resales_bought_idx on public.resales (bought_at desc);
alter table public.shifts enable row level security;
alter table public.resales enable row level security;
drop policy if exists "public shifts access" on public.shifts;
drop policy if exists "public resales access" on public.resales;
create policy "public shifts access" on public.shifts for all to anon, authenticated using (true) with check (true);
create policy "public resales access" on public.resales for all to anon, authenticated using (true) with check (true);
create unique index if not exists one_active_shift_idx on public.shifts ((ended_at is null)) where ended_at is null;
create extension if not exists pgcrypto;

create table if not exists public.goals (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(btrim(name)) > 0),
  category text not null default 'Другое',
  initial_balance bigint not null default 0,
  target_amount bigint not null check (target_amount > 0),
  deadline date,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Keep existing installations compatible with the expanded goal editor.
alter table public.goals
  add column if not exists category text not null default 'Другое',
  add column if not exists initial_balance bigint not null default 0,
  add column if not exists deadline date;

create or replace function public.set_goals_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists goals_updated_at on public.goals;
create trigger goals_updated_at
before update on public.goals
for each row execute function public.set_goals_updated_at();

alter table public.goals enable row level security;
grant select, insert, update on public.goals to anon;
grant select, insert, update on public.goals to authenticated;
drop policy if exists "public goals access" on public.goals;
create policy "public goals access" on public.goals
for all to anon, authenticated
using (true)
with check (true);
