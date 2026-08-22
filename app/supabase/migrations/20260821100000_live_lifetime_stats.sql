-- Pletskud has been frozen since January. Make it live.
--
-- THE BUG
-- `fixtures_lifetime_stats` is a MATERIALIZED view, and nothing in the codebase
-- has ever refreshed it. The only REFRESH MATERIALIZED VIEW statements anywhere
-- are for fixtures_leaderboard and fixtures_current_round_leaderboard;
-- process_match_after_update scores the submissions and updates the round stats,
-- then stops.
--
-- So every figure it feeds has been stuck at whatever was true the last time the
-- view happened to be rebuilt — which was the migration that last redefined it:
--   • Pletskud            (Dashboard)
--   • Korrekt 1-X-2       (Dashboard, and other people's profiles)
--   • Point pr. bud       (other people's profiles)
--
-- Exactly what the client reported: a correct result that never showed up.
--
-- THE FIX, AND WHY NOT A REFRESH
-- The obvious repair is to refresh it whenever a match is scored. That would be
-- wrong here: the view aggregates every submission ever made, and the trigger it
-- would hang off runs per match, repeatedly, while scores move during a live
-- round. Rebuilding a million-row aggregate on every goal is the last thing this
-- database needs going into a 5,000-player season.
--
-- A plain view has none of that cost. Every caller filters by user_id
-- (`useFixturesLifetimeStats`), and fixtures_submissions is keyed on
-- (user_id, match_id), so the filter rides the primary key and only ever touches
-- one person's rows. It is always correct, and there is nothing to keep in sync.
--
-- ACCESS IS UNCHANGED. A materialized view has no RLS, and a plain view runs with
-- its owner's rights unless security_invoker is set — so both bypass the
-- select_own_submissions policy identically. That is required, not incidental:
-- viewing someone else's profile shows their career stats. Deliberately NOT
-- setting security_invoker, which would break exactly that.

drop materialized view if exists public.fixtures_lifetime_stats;

-- Same columns, same rules, same names as the materialized version:
--   • 9 or 18 points  = the exact scoreline (18 being a Match of the Week double)
--   • 3 or more       = at least the right outcome
--   • states 5, 7, 8  = full time, after extra time, after penalties
create view public.fixtures_lifetime_stats as
  select
    fs.user_id,
    count(*) as submissions,
    count(*) filter (where fs.points = any (array[9, 18])) as correct_results,
    count(*) filter (where fs.points >= 3) as correct_outcomes,
    sum(fs.points) as points
  from public.fixtures_submissions fs
  join public.fixtures_matches fm on fm.id = fs.match_id
  where fm.state = any (array[5, 7, 8])
  group by fs.user_id;

grant select on public.fixtures_lifetime_stats to anon, authenticated, service_role;

comment on view public.fixtures_lifetime_stats is
  'Career totals per player: submissions, exact results (Pletskud), correct outcomes, points. A live view — it was materialized and never refreshed, which froze Pletskud for months.';
