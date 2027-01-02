-- ============================================================================
-- Deadline reminder — part 2: run AFTER the migration
-- 20270102120000_deadline_reminder_across_seasons.sql.
-- ============================================================================

create function pg_temp.expect(_label text, _season uuid, _round int, _expected text[]) returns void language plpgsql as $$
declare _got text[];
begin
  select array_agg(p.name || case when r.has_submission then ' [guessed]' else '' end || case when r.is_member then '' else ' [not a member]' end order by p.name)
    into _got
  from public.get_user_ids_for_deadline_by_round(_season, _round::smallint) r join public.profiles p on p.id = r.user_id;
  if _got is distinct from _expected then raise exception '%: expected %, got %', _label, _expected, _got; end if;
  raise notice 'PASS: %', _label;
end $$;

select pg_temp.expect('round 1 of spring reminds people who played at the end of autumn', '00000000-0000-0000-0000-00000000000b', 1, array[
  'already guessed spring 1 [guessed]',
  'legacy member, played autumn 18 and 19',
  'not a member, accepts offers, played autumn 18 [not a member]',
  'played autumn 19, forgot spring 1']);

select pg_temp.expect('round 2 still reminds people who skipped round 1', '00000000-0000-0000-0000-00000000000b', 2, array[
  'already guessed spring 1',
  'legacy member, played autumn 18 and 19',
  'played autumn 19, forgot spring 1']);

-- Inside a season the answer must be exactly what it was.
do $$
declare _n int;
begin
  for _n in 3..19 loop
    if exists (
      (select user_id, expo_push_tokens, is_member, has_submission from public.get_user_ids_for_deadline_by_round('00000000-0000-0000-0000-00000000000a', _n::smallint)
       except select * from public.reminder_before('00000000-0000-0000-0000-00000000000a', _n::smallint))
    ) or exists (
      (select user_id from public.reminder_before('00000000-0000-0000-0000-00000000000a', _n::smallint) b
       where exists (select 1 from public.fixtures_submissions s join public.fixtures_matches m on m.id = s.match_id
                     where s.user_id = b.user_id and m.season_id = '00000000-0000-0000-0000-00000000000a' and m.round_number between _n - 2 and _n)
       except select user_id from public.get_user_ids_for_deadline_by_round('00000000-0000-0000-0000-00000000000a', _n::smallint))
    ) then raise exception 'round % of autumn changed', _n; end if;
  end loop;
  raise notice 'PASS: rounds 3 to 19 of a season are unchanged';
end $$;
