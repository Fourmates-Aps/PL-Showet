-- ============================================================================
-- Player of the Week — part 1: minimal production-shaped schema + proof of the
-- bug. Runs ONLY against an empty Postgres (CI service container).
--
-- Rounds 12, 13, 14 with 590/591/592 candidates (the real numbers). Round 14's
-- vote is open. Asserts that WITHOUT the fix, the app's query
-- (select round_id from fixtures_round_players, capped at 1000 rows like
-- PostgREST) never returns round 14.
-- ============================================================================

do $$ begin create role authenticated nologin; exception when duplicate_object then null; end $$;
do $$ begin create role service_role nologin bypassrls; exception when duplicate_object then null; end $$;

create schema auth;
grant usage on schema auth to authenticated, service_role;
create function auth.uid() returns uuid language sql stable as $$
  select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid
$$;

create table public.profiles (
  id uuid primary key,
  is_member boolean not null default false,
  is_legacy_member boolean not null default false
);

create table public.fixtures_rounds (
  id uuid primary key,
  number int not null,
  player_vote_open boolean not null default false,
  player_vote_closes_at timestamptz
);

create table public.fixtures_round_players (
  id uuid primary key default gen_random_uuid(),
  round_id uuid not null references public.fixtures_rounds (id),
  name text not null
);

create table public.fixtures_player_votes (
  user_id uuid not null,
  round_id uuid not null references public.fixtures_rounds (id),
  player_id uuid not null references public.fixtures_round_players (id),
  primary key (user_id, round_id)
);

alter table public.fixtures_rounds enable row level security;
create policy "read rounds" on public.fixtures_rounds for select using (true);

-- Production policies, verbatim.
alter table public.fixtures_round_players enable row level security;
create policy read_round_players on public.fixtures_round_players for select to authenticated using (true);

alter table public.profiles enable row level security;
create policy "read profiles" on public.profiles for select using (true);

alter table public.fixtures_player_votes enable row level security;
create policy select_own_player_vote on public.fixtures_player_votes for select using (user_id = auth.uid());
create policy insert_valid_player_vote on public.fixtures_player_votes for insert
  with check ((user_id = auth.uid())
    and exists (select 1 from public.profiles pr where pr.id = auth.uid() and (pr.is_member or pr.is_legacy_member))
    and exists (select 1 from public.fixtures_rounds r where r.id = fixtures_player_votes.round_id and r.player_vote_open
                and (r.player_vote_closes_at is null or now() <= r.player_vote_closes_at))
    and exists (select 1 from public.fixtures_round_players p where p.id = fixtures_player_votes.player_id
                and p.round_id = fixtures_player_votes.round_id));

grant select on public.fixtures_rounds, public.fixtures_round_players, public.profiles to authenticated, service_role;
grant select, insert on public.fixtures_player_votes to authenticated, service_role;

insert into public.fixtures_rounds (id, number, player_vote_open, player_vote_closes_at) values
  ('00000000-0000-0000-0000-000000000012', 12, false, now() - interval '7 days'),
  ('00000000-0000-0000-0000-000000000013', 13, false, now() - interval '3 days'),
  ('00000000-0000-0000-0000-000000000014', 14, true,  now() + interval '17 hours'),
  ('00000000-0000-0000-0000-000000000015', 15, false, null);  -- next round, no vote yet

insert into public.fixtures_round_players (round_id, name)
  select '00000000-0000-0000-0000-000000000012', 'p' || g from generate_series(1, 590) g;
insert into public.fixtures_round_players (round_id, name)
  select '00000000-0000-0000-0000-000000000013', 'p' || g from generate_series(1, 591) g;
insert into public.fixtures_round_players (round_id, name)
  select '00000000-0000-0000-0000-000000000014', 'p' || g from generate_series(1, 592) g;

insert into public.profiles (id, is_member) values ('00000000-0000-0000-0000-0000000000ee', true);

-- RED: the app's query never sees round 14.
set role authenticated;
set request.jwt.claim.sub = '00000000-0000-0000-0000-0000000000ee';
do $$
begin
  if exists (
    select 1 from (select round_id from public.fixtures_round_players limit 1000) app_view
    where round_id = '00000000-0000-0000-0000-000000000014'
  ) then
    raise exception 'RED check failed: expected round 14 to be cut off by the 1000-row cap';
  end if;
  raise notice 'PASS (red): without the fix the app never receives the open round 14';
end
$$;
reset role;
reset request.jwt.claim.sub;
