-- Run once in Supabase: SQL Editor > New query > paste > Run. Safe to run more than once.
-- Fixes "Not allowed" / 401 / 403 when the site or admin tries to read your content.
-- (Row rules in setup.sql decide WHO can change things; these grants let the website reach the tables at all.)

grant usage on schema public to anon, authenticated;

do $$
begin
  if to_regclass('public.site_content') is not null then
    execute 'grant select on table public.site_content to anon, authenticated';
    execute 'grant update on table public.site_content to authenticated';
  end if;
  if to_regclass('public.download_counts') is not null then
    execute 'grant select on table public.download_counts to anon, authenticated';
  end if;
  if to_regprocedure('public.increment_download(text)') is not null then
    execute 'grant execute on function public.increment_download(text) to anon, authenticated';
  end if;
end $$;
