-- Run this once in Supabase: SQL Editor > New query > paste > Run.
-- Replace both copies of you@example.com with the email you will log in with.

create table if not exists site_content (
  id int primary key,
  data jsonb not null,
  updated_at timestamptz default now()
);
insert into site_content (id, data) values (1, '{}'::jsonb) on conflict (id) do nothing;

alter table site_content enable row level security;
create policy "anyone can read site" on site_content for select using (true);
create policy "owner can edit site" on site_content for update to authenticated
  using (auth.jwt() ->> 'email' = 'you@example.com')
  with check (auth.jwt() ->> 'email' = 'you@example.com');

insert into storage.buckets (id, name, public) values ('site-images', 'site-images', true) on conflict (id) do nothing;
create policy "owner can upload images" on storage.objects for insert to authenticated
  with check (bucket_id = 'site-images' and auth.jwt() ->> 'email' = 'you@example.com');
