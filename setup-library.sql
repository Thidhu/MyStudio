-- Run once in Supabase: SQL Editor > New query > paste > Run. Safe to run more than once.
-- Lets the admin page LIST and DELETE the files you have uploaded (File library section).
-- Replace thinleywangchuk478@gmail.com with the SAME email you used in setup.sql.

drop policy if exists "owner can list files" on storage.objects;
create policy "owner can list files" on storage.objects for select to authenticated
  using (bucket_id in ('site-files', 'site-images') and lower(auth.jwt() ->> 'email') = lower('thinleywangchuk478@gmail.com'));

drop policy if exists "owner can delete files" on storage.objects;
create policy "owner can delete files" on storage.objects for delete to authenticated
  using (bucket_id in ('site-files', 'site-images') and lower(auth.jwt() ->> 'email') = lower('thinleywangchuk478@gmail.com'));
