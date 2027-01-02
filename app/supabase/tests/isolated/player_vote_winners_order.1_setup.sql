-- ============================================================================
-- Player of the Week winners — part 1: minimal production-shaped schema.
-- Runs ONLY against an empty Postgres (CI service container).
--
-- Round numbers restart at 1 every season. Autumn rounds 18 and 19 have winners,
-- then round 1 of spring gets one.
-- ============================================================================

do $$ begin create role anon nologin; exception when duplicate_object then null; end $$;
do $$ begin create role authenticated nologin; exception when duplicate_object then null; end $$;
do $$ begin create role service_role nologin bypassrls; exception when duplicate_object then null; end $$;

create schema auth;
grant usage on schema auth to authenticated, service_role;
create function auth.uid() returns uuid language sql stable as $$
  select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid
$$;

create table public.profiles (id uuid primary key, is_member boolean not null, is_legacy_member boolean not null);
create table public.fixtures_rounds (
  id uuid primary key,
  number smallint not null,
  starts_at timestamptz not null,
  player_vote_open boolean not null default false,
  player_vote_closes_at timestamptz
);
create table public.fixtures_round_players (
  id uuid primary key default gen_random_uuid(),
  round_id uuid not null references public.fixtures_rounds (id),
  name text not null,
  club text not null,
  jersey_number integer,
  image_url text
);
create table public.fixtures_player_votes (
  user_id uuid not null,
  round_id uuid not null,
  player_id uuid not null references public.fixtures_round_players (id),
  primary key (user_id, round_id)
);

insert into public.profiles values ('00000000-0000-0000-0000-0000000000ee', true, false);
insert into public.fixtures_rounds (id, number, starts_at, player_vote_closes_at) values
  ('00000000-0000-0000-0000-000000000018', 18, '2026-12-26', '2026-12-28 23:00+00'),
  ('00000000-0000-0000-0000-000000000019', 19, '2027-01-01', '2027-01-04 23:00+00'),
  ('00000000-0000-0000-0000-000000000001', 1, '2027-01-05', '2027-01-11 23:00+00');
update public.fixtures_rounds set player_vote_closes_at = now() - interval '1 hour';
insert into public.fixtures_round_players (round_id, name, club)
  select id, 'winner of round ' || number, 'ARS' from public.fixtures_rounds;
insert into public.fixtures_player_votes (user_id, round_id, player_id)
  select '00000000-0000-0000-0000-0000000000ee', round_id, id from public.fixtures_round_players;
