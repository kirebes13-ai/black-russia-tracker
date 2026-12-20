create extension if not exists pgcrypto;

create table if not exists public.goals (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(btrim(name)) > 0),
  target_amount bigint not null check (target_amount > 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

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
