-- PL Showet test data — the fixtures prediction competition.
--
-- One tournament / one season / 13 rounds / 130 matches / ~20k submissions /
-- 50 friend leagues. Depends on 02_users.seed.sql having run first.
--
-- Timeline is relative to now():
--   rounds 1-10  finished   (state 5)      — published
--   round  11    in progress (mixed states) — published, active
--   round  12    upcoming   (state 1)      — published, open for predictions
--   round  13    upcoming   (state 1)      — NOT published, so the admin
--                                            dashboard has a round to publish
--
-- points and fixtures_stats are NOT hand-authored: they are produced by the
-- real update_submission_points() / update_fixtures_round_stats() routines, so
-- the seeded data matches whatever the scoring rules actually are.

begin;

-- Stable identifiers so re-runs are idempotent and rows are recognisable.
--   tournament 10000000-…  season 20000000-…  rounds 30000000-…
--   matches    40000000-…  leagues 50000000-…

-- ---------------------------------------------------------------------------
-- Clean up previous seed runs (children first — several FKs are ON DELETE
-- RESTRICT, so order is load-bearing).
-- ---------------------------------------------------------------------------

delete from public.fixtures_prizes where season_id = '20000000-0000-4000-8000-000000000001';
delete from public.fixtures_stats  where season_id = '20000000-0000-4000-8000-000000000001';
delete from public.fixtures_submissions
 where match_id in (select id from public.fixtures_matches
                     where season_id = '20000000-0000-4000-8000-000000000001');
delete from public.fixtures_matches   where season_id = '20000000-0000-4000-8000-000000000001';
delete from public.fixtures_rounds    where season_id = '20000000-0000-4000-8000-000000000001';
delete from public.fixtures_seasons   where id = '20000000-0000-4000-8000-000000000001';
delete from public.fixtures_tournaments where id = '10000000-0000-4000-8000-000000000001';
delete from public.fixtures_leagues   where id::text like '50000000-0000-4000-8000-%';

-- ---------------------------------------------------------------------------
-- Tournament + season
-- ---------------------------------------------------------------------------

insert into public.fixtures_tournaments (
  id, name, created_at, round_interval, min_matches_per_round,
  max_matches_per_round, sportmonks_id, active, defending_champion
)
values (
  '10000000-0000-4000-8000-000000000001',
  'Premier League',
  now() - interval '400 days',
  7, 8, 10, 8, true, null
);

insert into public.fixtures_seasons (
  id, created_at, tournament_id, sportmonks_id, next_round_starts_at,
  ends_at, name, active, published
)
values (
  '20000000-0000-4000-8000-000000000001',
  now() - interval '120 days',
  '10000000-0000-4000-8000-000000000001',
  23614,
  date_trunc('hour', now()) + interval '7 days',
  date_trunc('hour', now()) + interval '120 days',
  '2025/26',
  true,
  true
);

-- ---------------------------------------------------------------------------
-- Rounds — round 11 is "now"
-- ---------------------------------------------------------------------------

insert into public.fixtures_rounds (id, season_id, starts_at, ends_at, number, published, active)
select
  ('30000000-0000-4000-8000-' || lpad(to_hex(k), 12, '0'))::uuid,
  '20000000-0000-4000-8000-000000000001',
  date_trunc('hour', now()) - ((11 - k) * interval '7 days'),
  date_trunc('hour', now()) - ((11 - k) * interval '7 days') + interval '3 days',
  k::smallint,
  (k <= 12),
  (k = 11)
from generate_series(1, 13) as k;

-- ---------------------------------------------------------------------------
-- Matches — 10 per round via the circle method, so each of the 20 clubs plays
-- exactly once per round. Club 1 (ARS) is fixed; the other 19 rotate.
-- Home/away is swapped on odd rounds so the fixed club isn't always at home.
-- ---------------------------------------------------------------------------

insert into public.fixtures_matches (
  id, round_id, season_id, round_number, home, away, home_score, away_score,
  motw, starts_at, sportmonks_id, state
)
select
  ('40000000-0000-4000-8000-' || lpad(to_hex(k * 100 + i), 12, '0'))::uuid,
  ('30000000-0000-4000-8000-' || lpad(to_hex(k), 12, '0'))::uuid,
  '20000000-0000-4000-8000-000000000001',
  k::smallint,
  case when (k - 1) % 2 = 0 then pair.a else pair.b end,
  case when (k - 1) % 2 = 0 then pair.b else pair.a end,
  case when st.state > 1 then (abs(hashtext('h' || k || '-' || i)) % 4)::smallint else 0::smallint end,
  case when st.state > 1 then (abs(hashtext('a' || k || '-' || i)) % 4)::smallint else 0::smallint end,
  (i = k % 10),
  date_trunc('hour', now()) - ((11 - k) * interval '7 days')
    + ((i / 3) * interval '1 day')
    + interval '13 hours'
    + ((i % 3) * interval '2 hours'),
  100000 + (k * 100) + i,
  st.state
from generate_series(1, 13) as k
cross join generate_series(0, 9) as i
cross join lateral (
  select array['ARS','AVL','BOU','BRE','BHA','BUR','CHE','CRY','EVE','FUL',
               'LEE','LIV','MCI','MUN','NEW','NFO','SUN','TOT','WHU','WOL']::text[] as c
) clubs
cross join lateral (
  select
    case when i = 0 then clubs.c[1]
         else clubs.c[2 + (((k - 1) + i) % 19)] end as a,
    case when i = 0 then clubs.c[2 + ((k - 1) % 19)]
         else clubs.c[2 + (((k - 1) - i + 19) % 19)] end as b
) pair
cross join lateral (
  select (case
    when k <= 10 then 5                    -- FULL_TIME
    when k = 11 then
      case when i < 5 then 5               -- already finished
           when i < 7 then 2               -- FIRST_HALF, in play right now
           else 1 end                      -- NOT_STARTED
    else 1                                 -- NOT_STARTED
  end)::smallint as state
) st;

-- ---------------------------------------------------------------------------
-- Per-round prizes (fixtures_prizes) — shown on /fixtures/prizes
-- ---------------------------------------------------------------------------

insert into public.fixtures_prizes (season_id, round_number, name, price, link, image)
select
  '20000000-0000-4000-8000-000000000001',
  k::smallint,
  (array[
    'Cepter Bluetooth-højttaler',
    'PL Showet t-shirt',
    'Gavekort til Power 500 kr.',
    'Officiel Premier League-bold',
    'Cepter trådløse høretelefoner'
  ])[1 + ((k - 1) % 5)],
  (array['499 kr.', '249 kr.', '500 kr.', '299 kr.', '799 kr.'])[1 + ((k - 1) % 5)],
  'https://seed.plshowet.test/praemier/runde-' || k,
  'https://ik.imagekit.io/plshowet/seed/prize-' || (1 + ((k - 1) % 5)) || '.jpg'
from generate_series(1, 13) as k;

-- ---------------------------------------------------------------------------
-- Submissions — participation is decided per (user, round) so a user predicts
-- a whole round or none of it, which is how the app actually behaves.
-- Round 13 is unpublished, so nobody has predicted it.
--   rounds 1-10: ~35%   round 11: ~40%   round 12: ~25%
-- ---------------------------------------------------------------------------

insert into public.fixtures_submissions (user_id, match_id, home_score, away_score, points, updated_at)
select
  p.id,
  m.id,
  (abs(hashtext(p.id::text || m.id::text || 'h')) % 4)::smallint,
  (abs(hashtext(p.id::text || m.id::text || 'a')) % 4)::smallint,
  0,
  m.starts_at - interval '2 hours'
from public.profiles p
join auth.users u
  on u.id = p.id
 and u.email like '%@seed.plshowet.test'
join public.fixtures_rounds rd
  on rd.season_id = '20000000-0000-4000-8000-000000000001'
 and rd.number <= 12
join public.fixtures_matches m
  on m.round_id = rd.id
where (abs(hashtext(p.id::text || 'r' || rd.number::text)) % 100) <
      case
        when rd.number <= 10 then 35
        when rd.number = 11  then 40
        else 25
      end
on conflict (user_id, match_id) do nothing;

-- ---------------------------------------------------------------------------
-- Score the submissions and build fixtures_stats using the real routines.
-- Seeding runs as `postgres`, so ignore_points_upsert_trigger leaves the
-- computed points alone (it only zeroes them for other roles).
-- ---------------------------------------------------------------------------

select public.update_submission_points(m.id)
from public.fixtures_matches m
where m.season_id = '20000000-0000-4000-8000-000000000001'
  and m.state > 1;

select public.update_fixtures_round_stats('20000000-0000-4000-8000-000000000001'::uuid, rd.number::integer)
from public.fixtures_rounds rd
where rd.season_id = '20000000-0000-4000-8000-000000000001'
  and rd.number <= 11
order by rd.number;

-- ---------------------------------------------------------------------------
-- Friend leagues — 50, each hosted by a seeded user.
--
-- trg_join_league_for_host normally adds the host as a member, but it delegates
-- to join_league(), which inserts auth.uid() rather than NEW.host. Seeding runs
-- as `postgres` with no JWT, so auth.uid() is NULL and the insert would violate
-- fixtures_leagues_members.user_id NOT NULL. Disable the trigger and add the
-- host membership explicitly instead.
-- ---------------------------------------------------------------------------

alter table public.fixtures_leagues disable trigger trg_join_league_for_host;

insert into public.fixtures_leagues (id, name, password, host, created_at)
select
  ('50000000-0000-4000-8000-' || lpad(to_hex(n), 12, '0'))::uuid,
  (array['Kontorligaen','Fredagsbar','Klubhuset','De Røde Djævle','Anfield Kammerater',
         'Nordjyllands Bedste','Tipsterne','Sofaeksperterne','Vennerne','Bagholdet'
        ])[1 + ((n - 1) % 10)]
    || ' ' ||
  (array['A','B','2026','Elite','Old Boys'])[1 + (((n - 1) / 10) % 5)],
  'hemmelig' || n,
  ('00000000-0000-4000-8000-' || lpad(to_hex(1 + ((n * 7) % 500)), 12, '0'))::uuid,
  now() - ((100 - n) * interval '1 day')
from generate_series(1, 50) as n;

-- Host membership (what the disabled trigger would have done).
insert into private.fixtures_leagues_members (league_id, user_id, created_at)
select l.id, l.host, l.created_at
from public.fixtures_leagues l
where l.id::text like '50000000-0000-4000-8000-%'
on conflict (user_id, league_id) do nothing;

alter table public.fixtures_leagues enable trigger trg_join_league_for_host;

-- Remaining members: 2-15 per league.
insert into private.fixtures_leagues_members (league_id, user_id, created_at)
select
  ('50000000-0000-4000-8000-' || lpad(to_hex(n), 12, '0'))::uuid,
  ('00000000-0000-4000-8000-' || lpad(to_hex(1 + (((n * 7) + (k * 13)) % 500)), 12, '0'))::uuid,
  now() - ((90 - n) * interval '1 day')
from generate_series(1, 50) as n
cross join lateral generate_series(1, 2 + (n % 14)) as k
on conflict (user_id, league_id) do nothing;

-- Fills fixtures_leagues.defending_champion_pl from the season's stats.
select public.determine_defending_champion('20000000-0000-4000-8000-000000000001'::uuid);

commit;

-- ---------------------------------------------------------------------------
-- Materialised views are not refreshed by any trigger in the current schema
-- (process_match_after_update dropped the refresh call in 20260210221547),
-- so refresh them explicitly. Must run outside the transaction above.
-- ---------------------------------------------------------------------------

select public.refresh_leaderboards();
refresh materialized view public.fixtures_lifetime_stats;
