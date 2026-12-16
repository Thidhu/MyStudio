-- Run this once in Supabase: SQL Editor > New query > paste > Run.
-- Replace thinleywangchuk478@gmail.com with the SAME email you used in setup.sql.

-- 1) Download counter (anyone can read the numbers, only the site code can add to them)
create table if not exists download_counts (
  product_id text primary key,
  count bigint not null default 0
);
alter table download_counts enable row level security;
drop policy if exists "anyone can read counts" on download_counts;
create policy "anyone can read counts" on download_counts for select using (true);

create or replace function increment_download(pid text) returns bigint
language plpgsql security definer set search_path = public as $$
declare n bigint;
begin
  -- only count products that really exist on the site
  if pid is null or length(pid) > 60 or not exists (
    select 1 from site_content
    where id = 1 and data -> 'products' @> jsonb_build_array(jsonb_build_object('id', pid))
  ) then
    return 0;
  end if;
  insert into download_counts (product_id, count) values (pid, 1)
  on conflict (product_id) do update set count = download_counts.count + 1
  returning download_counts.count into n;
  return n;
end $$;
grant execute on function increment_download(text) to anon, authenticated;

-- 2) Storage bucket for the files people download (logos, fonts, zips...)
insert into storage.buckets (id, name, public) values ('site-files', 'site-files', true) on conflict (id) do nothing;
drop policy if exists "owner can upload files" on storage.objects;
create policy "owner can upload files" on storage.objects for insert to authenticated
  with check (bucket_id = 'site-files' and auth.jwt() ->> 'email' = 'thinleywangchuk478@gmail.com');
