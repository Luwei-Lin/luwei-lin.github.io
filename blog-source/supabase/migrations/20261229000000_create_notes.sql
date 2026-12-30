create table if not exists public.notes (
  id uuid primary key default gen_random_uuid(),
  title text not null default '',
  body text not null default '',
  published boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create or replace function public.touch_updated_at() returns trigger
language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end $$;

drop trigger if exists notes_touch_updated_at on public.notes;
create trigger notes_touch_updated_at before update on public.notes
  for each row execute function public.touch_updated_at();

alter table public.notes enable row level security;

drop policy if exists "public reads published" on public.notes;
create policy "public reads published" on public.notes
  for select using (published = true);

-- Explicit grants so the Data API roles can reach the table even if the project
-- does not auto-expose new tables. Row-level security still decides which rows.
grant select on public.notes to anon;
grant select, insert, update, delete on public.notes to authenticated;
