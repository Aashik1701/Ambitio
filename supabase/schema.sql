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
-- Stored files (added later). Private bucket, 50 MB per file (free plan cap), 150 MB per account, own-folder policies.
