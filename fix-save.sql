-- Fixes: "Nothing was saved" when you click Save to website.
-- Run in Supabase: SQL Editor > New query > paste > Run. Safe to run more than once.
-- The email below must be the SAME email you log in with (check Authentication > Users).

-- 1) Make sure the row the website saves into exists
insert into site_content (id, data) values (1, '{}'::jsonb) on conflict (id) do nothing;

-- 2) Make sure the content table is readable by everyone and the rules are switched on
alter table site_content enable row level security;
drop policy if exists "anyone can read site" on site_content;
create policy "anyone can read site" on site_content for select using (true);

-- 3) Allow saving (not case-sensitive, so Name@gmail.com and name@gmail.com both match)
grant select on table public.site_content to anon, authenticated;
grant update on table public.site_content to authenticated;

drop policy if exists "owner can edit site" on site_content;
create policy "owner can edit site" on site_content for update to authenticated
  using (lower(auth.jwt() ->> 'email') = lower('thinleywangchuk478@gmail.com'))
  with check (lower(auth.jwt() ->> 'email') = lower('thinleywangchuk478@gmail.com'));

-- 4) Allow uploading images and files with the same rule
drop policy if exists "owner can upload images" on storage.objects;
create policy "owner can upload images" on storage.objects for insert to authenticated
  with check (bucket_id = 'site-images' and lower(auth.jwt() ->> 'email') = lower('thinleywangchuk478@gmail.com'));

drop policy if exists "owner can upload files" on storage.objects;
create policy "owner can upload files" on storage.objects for insert to authenticated
  with check (bucket_id = 'site-files' and lower(auth.jwt() ->> 'email') = lower('thinleywangchuk478@gmail.com'));

-- 5) Check: these two lines should show the row and your policy
select id from site_content;
select policyname, cmd from pg_policies where tablename = 'site_content';
