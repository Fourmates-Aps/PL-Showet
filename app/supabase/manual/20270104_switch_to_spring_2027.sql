-- ============================================================================
-- Switch Fixtures from the autumn season to the spring season.
--
-- WHEN: Monday 4 January 2027 after 01:00, and before Tuesday 5 January 19:30
--       (Danish time). Paste the whole file into the Supabase SQL editor.
--
-- BEFORE: finish any prediction corrections for autumn in the admin panel.
--         Afterwards it only lists the running season.
--
-- 1. Run it exactly as it is. This is a TEST: it does everything, checks the
--    result and undoes it again. Nothing is changed. The editor may warn about
--    "destructive operations"; that is expected, choose to run the query.
-- 2. If every line says OK, change `true` to `false` in the last line and run
--    the whole file once more. That is the real switch.
--
-- If something is not as expected it stops with a message starting with STOP
-- and changes nothing. To go back after the real switch, run
-- 20270104_undo_switch_to_spring_2027.sql.
-- ============================================================================

create or replace function pg_temp.switch_fixtures_season(_test boolean)
returns table (step text, result text)
language plpgsql
as $$
declare
  _autumn constant uuid := '122760da-de01-469e-bbda-10fb2804f154'; -- "2026-27"
  _last_number constant smallint := 19;
  _spring uuid;
  _season public.fixtures_seasons;
  _last public.fixtures_rounds;
  _next public.fixtures_rounds;
  _unfinished text;
  _matches int;
  _kickoff timestamptz;
  _guesses int;
  _players int;
  _standings text;
  _trophies int;
  _prizes text;
  _steps text[] := '{}';
  _results text[] := '{}';
begin
  begin
    -- ── Is everything ready? ────────────────────────────────────────────────
    if exists (select 1 from public.fixtures_seasons where name = 'Forår 2027') then
      raise exception 'STOP: "Forår 2027" already exists, so the switch has already been done.';
    end if;

    select * into _season from public.fixtures_seasons where id = _autumn;
    if not found or not _season.active
       or (select count(*) from public.fixtures_seasons where active and tournament_id = _season.tournament_id) <> 1 then
      raise exception 'STOP: "2026-27" must be the only active season.';
    end if;

    select * into _last from public.fixtures_rounds where season_id = _autumn and number = _last_number;
    if not found then
      raise exception 'STOP: round % was not found.', _last_number;
    end if;
    -- The leaderboard opens on the latest round that is marked as started.
    if not _last.active then
      raise exception 'STOP: round % is not marked as started yet.', _last_number;
    end if;

    -- Any round: a postponed autumn match would also block the round after this one.
    select string_agg(format('%s-%s (round %s)', m.home, m.away, m.round_number), ', ' order by m.starts_at) into _unfinished
    from public.fixtures_matches m
    where m.season_id = _autumn and m.round_number <= _last_number and m.state not in (5, 7, 8);
    if _unfinished is not null then
      raise exception 'STOP: these autumn matches are not finished: %.', _unfinished;
    end if;

    select count(*) into _players from public.fixtures_stats where season_id = _autumn and round_number = _last_number;
    if _players = 0 then
      raise exception 'STOP: round % has no leaderboard yet.', _last_number;
    end if;

    -- The vote only opens for the active season, so autumn must stay active until it has.
    if _last.player_vote_closes_at is null then
      raise exception 'STOP: the Player of the Week vote for round % has not opened yet. Before Monday 01:00 Danish time: wait. After that: open it in the admin panel (Player of the Week, 2026-27, Runde %, "Open vote for 24h + notify") and run this again.', _last_number, _last_number;
    end if;

    select * into _next from public.fixtures_rounds where season_id = _autumn and number = _last_number + 1;
    if not found then
      raise exception 'STOP: the new round has not been created yet. The app does that within about an hour after the last match.';
    end if;

    select count(*), min(starts_at) into _matches, _kickoff from public.fixtures_matches where round_id = _next.id;
    if _matches = 0 then
      raise exception 'STOP: the new round has no matches.';
    end if;
    if _kickoff <= now() then
      raise exception 'STOP: the new round has already kicked off.';
    end if;

    -- Only an admin correction before kick-off leaves these. Nothing has been played, and
    -- moved along they would give round 1 the autumn totals.
    delete from public.fixtures_stats where season_id = _autumn and round_number = _next.number;

    select count(*) into _guesses
    from public.fixtures_submissions s join public.fixtures_matches m on m.id = s.match_id
    where m.round_id = _next.id;

    select md5(string_agg(concat_ws(':', user_id, round_number, points, rank, total_points, overall_rank), ',' order by round_number, user_id))
      into _standings
    from public.fixtures_stats where season_id = _autumn;

    -- ── The switch ──────────────────────────────────────────────────────────
    -- ends_at matters: the app opens the season that ends last.
    update public.fixtures_seasons
    set name = 'Efterår 2026', active = false, ends_at = now()
    where id = _autumn;

    insert into public.fixtures_seasons (tournament_id, sportmonks_id, name, active, published, starts_at, ends_at)
    values (_season.tournament_id, _season.sportmonks_id, 'Forår 2027', true, true, now(), _season.ends_at)
    returning id into _spring;

    -- Matches, guesses and votes follow the round through the foreign keys.
    update public.fixtures_rounds set season_id = _spring, number = 1 where id = _next.id;

    -- After the move: with the unplayed round still in autumn this would wipe every trophy.
    perform public.determine_defending_champion(_autumn);
    select count(*) into _trophies from public.fixtures_leagues where defending_champion_pl is not null;

    delete from public.fixtures_main_prizes where link ilike '%power.dk%';
    if not exists (select 1 from public.fixtures_main_prizes) then
      insert into public.fixtures_main_prizes (rank, name) values (1, 'Kommer snart');
    end if;
    select string_agg(name, ', ' order by rank) into _prizes from public.fixtures_main_prizes;

    -- ── Did it work? ────────────────────────────────────────────────────────
    if (select count(*) from public.fixtures_matches where round_id = _next.id and season_id = _spring and round_number = 1) <> _matches
       or (select count(*) from public.fixtures_submissions s join public.fixtures_matches m on m.id = s.match_id where m.season_id = _spring) <> _guesses then
      raise exception 'STOP: matches or predictions did not follow the new round.';
    end if;

    if (select md5(string_agg(concat_ws(':', user_id, round_number, points, rank, total_points, overall_rank), ',' order by round_number, user_id))
        from public.fixtures_stats where season_id = _autumn) is distinct from _standings then
      raise exception 'STOP: the autumn leaderboard would change.';
    end if;

    if (select id from public.fixtures_seasons where published order by ends_at desc limit 1) <> _spring then
      raise exception 'STOP: the app would still open the autumn season.';
    end if;

    _steps := array['Old season', 'Autumn leaderboard', 'New season', 'Round 1', 'Predictions already made', 'Friend-league trophies', 'Prizes'];
    _results := array[
      'OK: "2026-27" is now "Efterår 2026" and closed',
      format('OK: %s players, unchanged', _players),
      'OK: "Forår 2027" is running',
      format('OK: %s matches, first kick-off %s Danish time', _matches, to_char(_kickoff at time zone 'Europe/Copenhagen', 'DD Mon HH24:MI')),
      format('OK: %s kept', _guesses),
      format('OK: %s leagues show their autumn winner', _trophies),
      format('OK: %s', _prizes)
    ];

    if _test then
      raise exception 'test run' using errcode = 'ZZ001'; -- undoes everything above
    end if;
  exception
    when sqlstate 'ZZ001' then null;
  end;

  return query
    select 'RESULT'::text, case when _test then 'TEST ONLY: nothing was changed. Change true to false in the last line for the real switch.' else 'DONE: the season has been switched.' end
    union all
    select s, r from unnest(_steps, _results) as t (s, r);
end
$$;

select * from pg_temp.switch_fixtures_season(true);
