-- Essay grading: credits and usage log. Run once in Supabase > SQL Editor.
create table if not exists public.credits (
  user_id uuid primary key references auth.users(id) on delete cascade,
  balance int not null default 0 check (balance >= 0)
);
create table if not exists public.gradings (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  created_at timestamptz not null default now()
);
alter table public.credits enable row level security;
alter table public.gradings enable row level security;
drop policy if exists "read own balance" on public.credits;
create policy "read own balance" on public.credits for select using (auth.uid() = user_id);

-- Takes 1 credit. Returns the grading id, 0 = no credit, -1 = daily limit (5) reached.
create or replace function public.take_credit(uid uuid) returns bigint
language plpgsql security definer set search_path = public as $$
declare gid bigint;
begin
  perform 1 from credits where user_id = uid and balance > 0 for update;
  if not found then return 0; end if;
  if (select count(*) from gradings where user_id = uid and created_at > now() - interval '24 hours') >= 5 then return -1; end if;
  update credits set balance = balance - 1 where user_id = uid;
  insert into gradings (user_id) values (uid) returning id into gid;
  return gid;
end $$;

-- Gives the credit back if marking fails. Works once per grading.
create or replace function public.refund_credit(gid bigint) returns void
language plpgsql security definer set search_path = public as $$
declare uid uuid;
begin
  delete from gradings where id = gid returning user_id into uid;
  if uid is not null then update credits set balance = balance + 1 where user_id = uid; end if;
end $$;

revoke execute on function public.take_credit(uuid) from public, anon, authenticated;
revoke execute on function public.refund_credit(bigint) from public, anon, authenticated;
grant execute on function public.take_credit(uuid) to service_role;
grant execute on function public.refund_credit(bigint) to service_role;

-- AFTER A STUDENT PAYS: change the email and number, then run only these lines.
-- insert into public.credits (user_id, balance)
--   select id, 1 from auth.users where email = 'student@example.com'
--   on conflict (user_id) do update set balance = credits.balance + excluded.balance;
