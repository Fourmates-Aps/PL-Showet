-- ============================================================================
-- Fixtures guesses batch — part 1: minimal production-shaped schema + proof of
-- the bug. Runs ONLY against an empty Postgres (CI service container). Never
-- against a Supabase project.
--
-- Mirrors production: the authenticated/service_role roles, auth.uid(), the
-- fixtures_submissions RLS policies and its existing BEFORE triggers.
-- Ends by asserting that WITHOUT the fix, a single kicked-off match makes
-- Postgres reject the user's entire batch (the "can't send guesses" bug).
-- ============================================================================

do $$ begin create role authenticated nologin; exception when duplicate_object then null; end $$;
do $$ begin create role service_role nologin bypassrls; exception when duplicate_object then null; end $$;

create schema auth;
grant usage on schema auth to authenticated, service_role;
create function auth.uid() returns uuid language sql stable as $$
  select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid
$$;

create table public.fixtures_matches (
  id uuid primary key,
  state smallint not null,
  starts_at timestamptz not null
);

create table public.fixtures_submissions (
  user_id uuid not null,
  match_id uuid not null references public.fixtures_matches (id),
  home_score smallint not null,
  away_score smallint not null,
  points smallint not null default 0,
  updated_at timestamptz default now(),
  primary key (user_id, match_id)
);

alter table public.fixtures_matches enable row level security;
create policy "Enable read access for all users" on public.fixtures_matches for select using (true);

-- Production policies, verbatim.
alter table public.fixtures_submissions enable row level security;
create policy insert_valid_submission on public.fixtures_submissions for insert
  with check ((user_id = auth.uid()) and exists (
    select 1 from public.fixtures_matches m
    where m.id = fixtures_submissions.match_id and m.state = 1 and m.starts_at > now()));
create policy update_valid_submission on public.fixtures_submissions for update
  using (user_id = auth.uid())
  with check ((user_id = auth.uid()) and exists (
    select 1 from public.fixtures_matches m
    where m.id = fixtures_submissions.match_id and m.state = 1 and m.starts_at > now()));
create policy view on public.fixtures_submissions for select using (user_id = auth.uid());

grant select on public.fixtures_matches to authenticated, service_role;
grant select, insert, update on public.fixtures_submissions to authenticated, service_role;

-- Production's existing BEFORE triggers, verbatim.
create function public.ignore_points_upsert() returns trigger language plpgsql as $$
begin
  if current_user not in ('postgres', 'service_role', 'supabase_admin') then
    if tg_op = 'UPDATE' then
      new.points := old.points;
    elsif tg_op = 'INSERT' then
      new.points := 0;
    end if;
  end if;
  return new;
end;
$$;
create trigger ignore_points_upsert_trigger before insert or update on public.fixtures_submissions
  for each row execute function public.ignore_points_upsert();

create function public.update_fixtures_submissions_updated_at() returns trigger language plpgsql as $$
begin
  if (new.home_score is distinct from old.home_score or
      new.away_score is distinct from old.away_score or
      new.updated_at is distinct from old.updated_at) then
    new.updated_at := now();
  end if;
  return new;
end;
$$;
create trigger trg_update_fixtures_submissions_updated_at before update on public.fixtures_submissions
  for each row execute function public.update_fixtures_submissions_updated_at();

-- A Saturday: 12:30 game just kicked off (state not flipped yet), a postponed
-- game, and two games still to come.
insert into public.fixtures_matches (id, state, starts_at) values
  ('00000000-0000-0000-0000-0000000000a1', 1,  now() + interval '3 hours'),   -- open
  ('00000000-0000-0000-0000-0000000000a2', 1,  now() - interval '1 minute'),  -- kicked off, live job lagging
  ('00000000-0000-0000-0000-0000000000a3', 10, now() + interval '2 days'),    -- POSTPONED
  ('00000000-0000-0000-0000-0000000000a4', 1,  now() + interval '5 hours');   -- open

-- RED: without the fix the whole batch is rejected.
set role authenticated;
set request.jwt.claim.sub = '00000000-0000-0000-0000-0000000000ee';
do $$
begin
  begin
    insert into public.fixtures_submissions (user_id, match_id, home_score, away_score) values
      (auth.uid(), '00000000-0000-0000-0000-0000000000a1', 1, 0),
      (auth.uid(), '00000000-0000-0000-0000-0000000000a2', 2, 2),
      (auth.uid(), '00000000-0000-0000-0000-0000000000a4', 0, 1)
    on conflict (user_id, match_id) do update
      set home_score = excluded.home_score, away_score = excluded.away_score;
    raise exception 'RED check failed: expected the batch to be rejected without the fix';
  exception when insufficient_privilege then
    raise notice 'PASS (red): without the fix, one kicked-off match rejects the whole batch';
  end;
end
$$;
reset role;
reset request.jwt.claim.sub;

-- RED 2: without the fix, one half-filled guess (away score missing) rejects the whole batch.
set role authenticated;
set request.jwt.claim.sub = '00000000-0000-0000-0000-0000000000ee';
do $$
begin
  begin
    insert into public.fixtures_submissions (user_id, match_id, home_score, away_score) values
      (auth.uid(), '00000000-0000-0000-0000-0000000000a1', 1, 0),
      (auth.uid(), '00000000-0000-0000-0000-0000000000a4', 2, null)
    on conflict (user_id, match_id) do update
      set home_score = excluded.home_score, away_score = excluded.away_score;
    raise exception 'RED 2 check failed: expected the batch to be rejected without the fix';
  exception when not_null_violation then
    raise notice 'PASS (red): without the fix, one half-filled guess rejects the whole batch';
  end;
end
$$;
reset role;
reset request.jwt.claim.sub;
