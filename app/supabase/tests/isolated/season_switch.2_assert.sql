-- ============================================================================
-- Season switch — part 2: run AFTER manual/20270104_switch_to_spring_2027.sql,
-- in the same session (that file defines a pg_temp function). Leaves the season
-- switched, which is what part 3 starts from. Raises on the first failed assertion.
-- ============================================================================

-- 1. The file as shipped is a test run: it must leave everything untouched.
do $$
begin
  if public.fixtures_state() <> (select state from public.state_before) then
    raise exception 'the test run changed something';
  end if;
  raise notice 'PASS: running the file as shipped changes nothing';
end $$;

-- 2. It refuses to run in a wrong situation, and says why.
create function pg_temp.expect_stop(_label text, _prepare text, _expected text) returns void language plpgsql as $$
declare _before text; _message text;
begin
  begin
    execute _prepare;
    _before := public.fixtures_state();
    begin
      perform * from pg_temp.switch_fixtures_season(false);
    exception when others then
      _message := sqlerrm;
    end;
    if _message is null then raise exception 'NOT STOPPED: %', _label; end if;
    if _message not like _expected then raise exception 'WRONG MESSAGE for %: %', _label, _message; end if;
    if public.fixtures_state() <> _before then raise exception 'CHANGED SOMETHING: %', _label; end if;
    raise exception 'undo this case' using errcode = 'ZZ999';
  exception when sqlstate 'ZZ999' then null;
  end;
  raise notice 'PASS: stops when %', _label;
end $$;

select pg_temp.expect_stop('a round 19 match is not finished',
  $q$update public.fixtures_matches set state = 1 where home = 'MCI'$q$, 'STOP:%MCI-TOT%');
select pg_temp.expect_stop('a round 19 match is postponed',
  $q$update public.fixtures_matches set state = 10 where home = 'ARS'$q$, 'STOP:%ARS-IPS%');
select pg_temp.expect_stop('an older autumn match was never played',
  $q$update public.fixtures_matches set state = 10 where home = 'EVE'$q$, 'STOP:%EVE-FUL%');
select pg_temp.expect_stop('round 19 is not marked as started, so the final table would open on round 18',
  $q$update public.fixtures_rounds set active = false where number = 19 and season_id = '122760da-de01-469e-bbda-10fb2804f154'$q$, 'STOP:%started%');
select pg_temp.expect_stop('round 19 has no leaderboard yet',
  $q$delete from public.fixtures_stats where round_number = 19 and season_id = '122760da-de01-469e-bbda-10fb2804f154'$q$, 'STOP:%leaderboard%');
select pg_temp.expect_stop('the Player of the Week vote has not opened',
  $q$update public.fixtures_rounds set player_vote_open = false, player_vote_closes_at = null where number = 19 and season_id = '122760da-de01-469e-bbda-10fb2804f154'$q$, 'STOP:%vote%');
select pg_temp.expect_stop('the new round does not exist yet',
  $q$delete from public.fixtures_submissions where match_id in (select id from public.fixtures_matches where round_number = 20);
     delete from public.fixtures_matches where round_number = 20; delete from public.fixtures_rounds where number = 20$q$, 'STOP:%not been created%');
select pg_temp.expect_stop('the new round has kicked off',
  $q$update public.fixtures_matches set starts_at = now() - interval '1 minute' where home = 'LIV'$q$, 'STOP:%kicked off%');

-- 3. New prizes that are already in the admin panel are kept.
do $$
declare _prizes text[];
begin
  begin
    delete from public.fixtures_main_prizes;
    insert into public.fixtures_main_prizes (rank, name, link) values (1, 'Ny præmie', 'https://example.com/prize');
    perform * from pg_temp.switch_fixtures_season(false);
    select array_agg(name) into _prizes from public.fixtures_main_prizes;
    raise exception 'undo this case' using errcode = 'ZZ999';
  exception when sqlstate 'ZZ999' then null;
  end;
  if _prizes is distinct from array['Ny præmie'] then raise exception 'new prizes were overwritten: %', _prizes; end if;
  raise notice 'PASS: prizes the client already sent are kept';
end $$;

-- 4. An admin corrected a guess in the new round before the switch. That writes
--    leaderboard rows for a round nobody has played; they must not stop the
--    switch, and must not give spring the autumn totals.
do $$
declare _spring_rows int; _autumn_rounds int;
begin
  begin
    insert into public.fixtures_stats (season_id, user_id, round_number, points, rank, total_points, overall_rank)
      select season_id, user_id, 20, 0, 1, total_points, overall_rank from public.fixtures_stats
      where round_number = 19 and season_id = '122760da-de01-469e-bbda-10fb2804f154';
    perform * from pg_temp.switch_fixtures_season(false);
    select count(*) into _spring_rows from public.fixtures_stats s join public.fixtures_seasons f on f.id = s.season_id where f.name = 'Forår 2027';
    select max(round_number) into _autumn_rounds from public.fixtures_stats where season_id = '122760da-de01-469e-bbda-10fb2804f154';
    raise exception 'undo this case' using errcode = 'ZZ999';
  exception when sqlstate 'ZZ999' then null;
  end;
  if _spring_rows <> 0 or _autumn_rounds <> 19 then raise exception 'unplayed leaderboard rows survived: spring %, autumn round %', _spring_rows, _autumn_rounds; end if;
  raise notice 'PASS: an early admin correction neither blocks the switch nor leaks autumn points';
end $$;

-- 5. The real switch.
create temp table autumn_before as
  select * from public.fixtures_stats where season_id = '122760da-de01-469e-bbda-10fb2804f154';
create temp table report as select * from pg_temp.switch_fixtures_season(false);

do $$
declare
  _old public.fixtures_seasons;
  _new public.fixtures_seasons;
  _round public.fixtures_rounds;
begin
  select * into _old from public.fixtures_seasons where id = '122760da-de01-469e-bbda-10fb2804f154';
  select * into _new from public.fixtures_seasons where name = 'Forår 2027';

  if _old.name <> 'Efterår 2026' or _old.active or not _old.published then raise exception 'autumn season wrong: %', _old; end if;
  if not _new.active or not _new.published or _new.ends_at <> (select season_ends_at from public.state_before) then raise exception 'spring season wrong: %', _new; end if;
  if _new.sportmonks_id <> 28083 or _new.tournament_id <> _old.tournament_id then raise exception 'spring season must use the same league data'; end if;
  if (select count(*) from public.fixtures_seasons where active) <> 1 then raise exception 'exactly one season must be active'; end if;
  raise notice 'PASS: autumn is renamed and closed, spring is running';

  -- The app opens the season that ends last; the website opens the active one.
  if (select name from public.fixtures_seasons where published order by ends_at desc limit 1) <> 'Forår 2027' then
    raise exception 'the app would still open the autumn season';
  end if;
  raise notice 'PASS: app and website both open spring';

  select * into _round from public.fixtures_rounds where id = '00000000-0000-0000-0000-000000000020';
  if _round.season_id <> _new.id or _round.number <> 1 then raise exception 'the new round must be round 1 of spring: %', _round; end if;
  if (select count(*) from public.fixtures_matches where round_id = _round.id and season_id = _new.id and round_number = 1) <> 2 then
    raise exception 'the matches did not follow the round';
  end if;
  if (select count(*) from public.fixtures_submissions s join public.fixtures_matches m on m.id = s.match_id where m.season_id = _new.id) <> 3 then
    raise exception 'guesses were lost';
  end if;
  raise notice 'PASS: the new round is round 1 of spring, with its matches and guesses';

  if exists (
    (select * from autumn_before except select * from public.fixtures_stats where season_id = _old.id)
    union all
    (select * from public.fixtures_stats where season_id = _old.id except select * from autumn_before)
  ) then raise exception 'the autumn leaderboard changed'; end if;
  if (select max(number) from public.fixtures_rounds where season_id = _old.id) <> 19 then raise exception 'autumn must end with round 19'; end if;
  raise notice 'PASS: the autumn leaderboard is saved unchanged';

  if not (select player_vote_open from public.fixtures_rounds where id = '00000000-0000-0000-0000-000000000019') then
    raise exception 'the Player of the Week vote must stay open';
  end if;
  raise notice 'PASS: the Player of the Week vote keeps running';

  if (select defending_champion_pl from public.fixtures_leagues where name = 'Clear winner') is distinct from '00000000-0000-0000-0000-0000000000a1'::uuid then
    raise exception 'the trophy must go to the autumn winner';
  end if;
  if (select defending_champion_pl from public.fixtures_leagues where name = 'Level on points') is not null then
    raise exception 'no trophy when two players are level';
  end if;
  raise notice 'PASS: trophies show the autumn winners';

  if (select jsonb_agg(jsonb_build_array(rank, name, price, image, link)) from public.fixtures_main_prizes) <> '[[1, "Kommer snart", null, null, null]]'::jsonb then
    raise exception 'prizes must say Kommer snart only';
  end if;
  raise notice 'PASS: prizes say Kommer snart';

  if not exists (select 1 from report where result like 'DONE%') then raise exception 'the report must say DONE'; end if;
  raise notice 'PASS: the report says it is done';
end $$;

-- 6. It cannot run twice.
select pg_temp.expect_stop('it has already been done', 'select 1', 'STOP:%already%');

create table public.state_switched as select public.fixtures_state() as state;
