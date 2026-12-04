-- Run once in the SQL Editor of your existing PERFRA Supabase project.
-- Separate from public.perfumes; saving never publishes a community fragrance.
begin;
create table if not exists public.perfra_saved_scents (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null check (char_length(btrim(name)) between 1 and 24),
  formula jsonb not null check (jsonb_typeof(formula) = 'object'),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists perfra_saved_scents_owner_updated_idx on public.perfra_saved_scents(user_id, updated_at desc);
alter table public.perfra_saved_scents enable row level security;
revoke all on public.perfra_saved_scents from public, anon, authenticated;
grant select, insert, update, delete on public.perfra_saved_scents to authenticated;
drop policy if exists "Read own scents" on public.perfra_saved_scents;
create policy "Read own scents" on public.perfra_saved_scents for select to authenticated using ((select auth.uid()) = user_id);
drop policy if exists "Create own scents" on public.perfra_saved_scents;
create policy "Create own scents" on public.perfra_saved_scents for insert to authenticated with check ((select auth.uid()) = user_id);
drop policy if exists "Update own scents" on public.perfra_saved_scents;
create policy "Update own scents" on public.perfra_saved_scents for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
drop policy if exists "Delete own scents" on public.perfra_saved_scents;
create policy "Delete own scents" on public.perfra_saved_scents for delete to authenticated using ((select auth.uid()) = user_id);
commit;
