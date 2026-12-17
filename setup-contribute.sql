-- Run once in Supabase: SQL Editor > New query > paste > Run. Safe to run more than once.
-- Creates the inbox for the Contribute page: visitors can SEND work; only you can read, open or delete it.
-- The email below must be the same one you log in to the admin with.

create table if not exists contributions (
  id bigint generated always as identity primary key,
  created_at timestamptz not null default now(),
  name text not null check (char_length(name) between 1 and 80),
  contact text check (char_length(contact) <= 120),
  kind text not null check (char_length(kind) <= 40),
  title text not null check (char_length(title) between 1 and 120),
  message text check (char_length(message) <= 2000),
  file text check (char_length(file) <= 160),
  consent boolean not null default false,
  status text not null default 'pending'
);
alter table contributions enable row level security;

grant insert on table public.contributions to anon, authenticated;
grant select, update, delete on table public.contributions to authenticated;

drop policy if exists "visitors can send contributions" on contributions;
create policy "visitors can send contributions" on contributions for insert to anon, authenticated
  with check (status = 'pending' and consent = true);

drop policy if exists "owner can read contributions" on contributions;
create policy "owner can read contributions" on contributions for select to authenticated
  using (lower(auth.jwt() ->> 'email') = lower('thinleywangchuk478@gmail.com'));

drop policy if exists "owner can update contributions" on contributions;
create policy "owner can update contributions" on contributions for update to authenticated
  using (lower(auth.jwt() ->> 'email') = lower('thinleywangchuk478@gmail.com'))
  with check (lower(auth.jwt() ->> 'email') = lower('thinleywangchuk478@gmail.com'));

drop policy if exists "owner can delete contributions" on contributions;
create policy "owner can delete contributions" on contributions for delete to authenticated
  using (lower(auth.jwt() ->> 'email') = lower('thinleywangchuk478@gmail.com'));

-- Private storage bucket for the files (10 MB each). Visitors can upload only; they can never read.
insert into storage.buckets (id, name, public, file_size_limit)
values ('contributions', 'contributions', false, 10485760)
on conflict (id) do update set public = false, file_size_limit = 10485760;

drop policy if exists "visitors can upload contribution files" on storage.objects;
create policy "visitors can upload contribution files" on storage.objects for insert to anon, authenticated
  with check (
    bucket_id = 'contributions'
    and lower(storage.extension(name)) in ('pdf','doc','docx','txt','rtf','odt','ppt','pptx','xls','xlsx','csv',
      'png','jpg','jpeg','gif','webp','svg','psd','ai','eps','indd','ttf','otf','woff','woff2','zip','mp3','wav','mp4','mov')
  );

drop policy if exists "owner can read contribution files" on storage.objects;
create policy "owner can read contribution files" on storage.objects for select to authenticated
  using (bucket_id = 'contributions' and lower(auth.jwt() ->> 'email') = lower('thinleywangchuk478@gmail.com'));

drop policy if exists "owner can delete contribution files" on storage.objects;
create policy "owner can delete contribution files" on storage.objects for delete to authenticated
  using (bucket_id = 'contributions' and lower(auth.jwt() ->> 'email') = lower('thinleywangchuk478@gmail.com'));
