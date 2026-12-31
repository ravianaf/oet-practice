-- Saves test scores and feedback. Run once in Supabase > SQL Editor. Safe to run again.
create table if not exists public.results (
  id bigint generated always as identity primary key,
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  test text not null check (char_length(test) <= 60),
  score int not null,
  total int not null,
  created_at timestamptz not null default now(),
  check (total between 1 and 100 and score between 0 and total)
);
create table if not exists public.feedback (
  id bigint generated always as identity primary key,
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  subtest text check (char_length(subtest) <= 40),
  difficulty text check (char_length(difficulty) <= 40),
  useful text check (char_length(useful) <= 40),
  comment text check (char_length(comment) <= 2000),
  created_at timestamptz not null default now()
);
alter table public.results enable row level security;
alter table public.feedback enable row level security;
-- students can only add their own rows; nobody can read them through the website
drop policy if exists "add own result" on public.results;
create policy "add own result" on public.results for insert to authenticated with check (auth.uid() = user_id);
drop policy if exists "add own feedback" on public.feedback;
create policy "add own feedback" on public.feedback for insert to authenticated with check (auth.uid() = user_id);
grant insert on public.results, public.feedback to authenticated;
