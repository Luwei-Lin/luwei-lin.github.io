-- Run AFTER the first GitHub login. Replace OWNER_UID (both places) with your
-- user id from Supabase -> Authentication -> Users.
drop policy if exists "owner full access" on public.notes;
create policy "owner full access" on public.notes
  for all
  using (auth.uid() = 'OWNER_UID'::uuid)
  with check (auth.uid() = 'OWNER_UID'::uuid);
