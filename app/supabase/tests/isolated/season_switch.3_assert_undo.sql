-- ============================================================================
-- Season switch — part 3: run AFTER part 2 and then
-- manual/20270104_undo_switch_to_spring_2027.sql, in the same session.
-- ============================================================================

do $$
begin
  if public.fixtures_state() <> (select state from public.state_switched) then
    raise exception 'the undo file as shipped must not change anything';
  end if;
  raise notice 'PASS: running the undo file as shipped changes nothing';

  perform * from pg_temp.undo_fixtures_season_switch(false);
  if public.fixtures_state() <> (select state from public.state_before) then
    raise exception 'undo did not restore the old state';
  end if;
  raise notice 'PASS: undo restores everything';
end $$;

-- Once round 1 has started, undoing would throw away real results: refuse.
select * from pg_temp.switch_fixtures_season(false);
update public.fixtures_matches set starts_at = now() - interval '1 minute' where home = 'LIV';
do $$
declare _message text;
begin
  begin
    perform * from pg_temp.undo_fixtures_season_switch(false);
  exception when others then _message := sqlerrm;
  end;
  if _message is null or _message not like 'STOP:%already started%' then
    raise exception 'undo must refuse after kick-off, got: %', _message;
  end if;
  raise notice 'PASS: undo refuses after kick-off';
end $$;
