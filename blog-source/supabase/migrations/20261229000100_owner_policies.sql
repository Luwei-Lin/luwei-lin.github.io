-- Only the owner (Supabase user id of the GitHub account Luwei-Lin) can read,
-- insert, update and delete any note. Everyone else only gets the public
-- "published = true" select policy from the first migration.
drop policy if exists "owner full access" on public.notes;
create policy "owner full access" on public.notes
  for all
  using (auth.uid() = 'aeda1442-2c2f-4c0d-a997-8fdf0490945e'::uuid)
  with check (auth.uid() = 'aeda1442-2c2f-4c0d-a997-8fdf0490945e'::uuid);
