-- Run once in the Supabase SQL editor. Safe to re-run.
create extension if not exists pgcrypto;
create table if not exists public.runs (
  id uuid primary key default gen_random_uuid(),
  tab text not null check (tab in ('marketing','sales','hr','finance')),
  title text not null check (char_length(title) <= 120),
  summary text not null check (char_length(summary) <= 400),
  created_at timestamptz not null default now()
);
alter table public.runs add column if not exists user_id uuid default auth.uid() references auth.users(id) on delete cascade;
alter table public.runs enable row level security;
-- Old open demo policies are replaced: runs now belong to the signed-in user.
drop policy if exists "demo read" on public.runs;
drop policy if exists "demo insert" on public.runs;
drop policy if exists "own read" on public.runs;
drop policy if exists "own insert" on public.runs;
create policy "own read" on public.runs for select to authenticated using (user_id = auth.uid());
create policy "own insert" on public.runs for insert to authenticated with check (user_id = auth.uid());
revoke all on public.runs from anon;
grant usage on schema public to authenticated;
grant select, insert on public.runs to authenticated;
-- Saved inputs and delete (added later)
alter table public.runs add column if not exists payload jsonb;
alter table public.runs add column if not exists has_inputs boolean not null default false;
do $$ begin alter table public.runs add constraint runs_payload_size check (payload is null or pg_column_size(payload) <= 200000) not valid; exception when duplicate_object then null; end $$;
drop policy if exists "own delete" on public.runs;
create policy "own delete" on public.runs for delete to authenticated using (user_id = auth.uid());
grant delete on public.runs to authenticated;
-- Stored files (added later). Private bucket 'finance-files': files are kept in 40 MB parts (free plan allows 50 MB per object).
-- Limits in the policies: 500 MB per account, 900 MB across all accounts of the 1 GB free plan.
insert into storage.buckets (id,name,public,file_size_limit) values ('finance-files','finance-files',false,52428800) on conflict (id) do update set public=false,file_size_limit=52428800;
create table if not exists public.stored_files (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  name text not null check (char_length(name) <= 200),
  path text not null unique,
  size_bytes bigint not null check (size_bytes > 0 and size_bytes <= 52428800),
  created_at timestamptz not null default now()
);
alter table public.stored_files enable row level security;
drop policy if exists "own files read" on public.stored_files;
drop policy if exists "own files insert" on public.stored_files;
drop policy if exists "own files delete" on public.stored_files;
create policy "own files read" on public.stored_files for select to authenticated using (user_id = auth.uid());
create policy "own files insert" on public.stored_files for insert to authenticated with check (user_id = auth.uid() and (select coalesce(sum(size_bytes),0) from public.stored_files f where f.user_id = auth.uid()) + size_bytes <= 157286400);
create policy "own files delete" on public.stored_files for delete to authenticated using (user_id = auth.uid());
revoke all on public.stored_files from anon;
grant select, insert, delete on public.stored_files to authenticated;
drop policy if exists "ops own objects read" on storage.objects;
drop policy if exists "ops own objects insert" on storage.objects;
drop policy if exists "ops own objects delete" on storage.objects;
create policy "ops own objects read" on storage.objects for select to authenticated using (bucket_id = 'finance-files' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "ops own objects insert" on storage.objects for insert to authenticated with check (bucket_id = 'finance-files' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "ops own objects delete" on storage.objects for delete to authenticated using (bucket_id = 'finance-files' and (storage.foldername(name))[1] = auth.uid()::text);
create or replace function public.delete_my_account() returns void language plpgsql security definer set search_path = '' as $f$ begin delete from auth.users where id = auth.uid(); end $f$;
revoke all on function public.delete_my_account() from public, anon;
grant execute on function public.delete_my_account() to authenticated;
alter table public.stored_files add column if not exists parts int not null default 0;
alter table public.stored_files drop constraint if exists stored_files_size_bytes_check;
alter table public.stored_files add constraint stored_files_size_bytes_check check (size_bytes > 0 and size_bytes <= 524288000);
create or replace function public.storage_total() returns bigint language sql stable security definer set search_path = '' as $f$ select coalesce(sum(size_bytes),0)::bigint from public.stored_files $f$;
revoke all on function public.storage_total() from public, anon;
grant execute on function public.storage_total() to authenticated;
drop policy if exists "own files insert" on public.stored_files;
create policy "own files insert" on public.stored_files for insert to authenticated with check (user_id = auth.uid() and (select coalesce(sum(size_bytes),0) from public.stored_files f where f.user_id = auth.uid()) + size_bytes <= 524288000 and public.storage_total() + size_bytes <= 943718400);
drop policy if exists "ops own objects update" on storage.objects;
create policy "ops own objects update" on storage.objects for update to authenticated using (bucket_id = 'finance-files' and (storage.foldername(name))[1] = auth.uid()::text) with check (bucket_id = 'finance-files' and (storage.foldername(name))[1] = auth.uid()::text);
