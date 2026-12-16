-- OPTIONAL: stops one visitor from inflating a download count by clicking again and again.
-- The same visitor (by network address, kept only as a one-way hash) counts once per product per hour.
-- Run in Supabase: SQL Editor > New query > paste > Run. Safe to run more than once.
-- Run setup-downloads.sql first.

create table if not exists download_log (
  product_id text not null,
  visitor text not null,
  at timestamptz not null default now()
);
create index if not exists download_log_lookup on download_log (product_id, visitor, at);
alter table download_log enable row level security;   -- no policies: nobody can read it from the website

create or replace function increment_download(pid text) returns bigint
language plpgsql security definer set search_path = public as $$
declare
  n bigint;
  ip text := coalesce(current_setting('request.headers', true)::json ->> 'x-forwarded-for', '');
  v text := case when ip = '' then null else md5(ip) end;
begin
  if pid is null or length(pid) > 60 or not exists (
    select 1 from site_content
    where id = 1 and (data -> 'products') @> jsonb_build_array(jsonb_build_object('id', pid))
  ) then
    return 0;
  end if;

  if v is not null then
    if exists (select 1 from download_log where product_id = pid and visitor = v and at > now() - interval '1 hour') then
      select count into n from download_counts where product_id = pid;
      return coalesce(n, 0);
    end if;
    insert into download_log (product_id, visitor) values (pid, v);
    delete from download_log where at < now() - interval '2 days';
  end if;

  insert into download_counts (product_id, count) values (pid, 1)
  on conflict (product_id) do update set count = download_counts.count + 1
  returning download_counts.count into n;
  return n;
end $$;
grant execute on function increment_download(text) to anon, authenticated;
