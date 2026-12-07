-- ============================================================================
-- Point adjustments — part 2: run AFTER 20261208130000_fixtures_point_adjustments.sql.
-- Inserts credits like the real compensation, recomputes, asserts.
-- ============================================================================
insert into public.fixtures_point_adjustments (season_id, round_number, user_id, points, reason) values
  ('00000000-0000-0000-0000-00000000000f', 14, '00000000-0000-0000-0000-0000000000bb', 7,  'test outage'),
  ('00000000-0000-0000-0000-00000000000f', 13, '00000000-0000-0000-0000-0000000000cc', 29, 'test outage');

-- idempotent: running the same credits again changes nothing
insert into public.fixtures_point_adjustments (season_id, round_number, user_id, points, reason) values
  ('00000000-0000-0000-0000-00000000000f', 14, '00000000-0000-0000-0000-0000000000bb', 7, 'test outage')
on conflict do nothing;

select public.update_fixtures_round_stats('00000000-0000-0000-0000-00000000000f', 13);
select public.update_fixtures_round_stats('00000000-0000-0000-0000-00000000000f', 14);
refresh materialized view public.fixtures_lifetime_stats;

do $$
declare
  s uuid := '00000000-0000-0000-0000-00000000000f';
  a uuid := '00000000-0000-0000-0000-0000000000aa';
  b uuid := '00000000-0000-0000-0000-0000000000bb';
  c uuid := '00000000-0000-0000-0000-0000000000cc';
begin
  if (select count(*) from public.fixtures_point_adjustments) <> 2 then raise exception 'credits must be idempotent'; end if;

  -- round points
  if (select points from public.fixtures_stats where season_id = s and user_id = b and round_number = 14) <> 16 then
    raise exception 'B round 14 must be 9 + 7 = 16';
  end if;
  if (select points from public.fixtures_stats where season_id = s and user_id = c and round_number = 13) <> 29 then
    raise exception 'C round 13 must be 0 + 29 = 29 (user with no round-13 guesses still gets a row)';
  end if;
  if (select points from public.fixtures_stats where season_id = s and user_id = a and round_number = 14) <> 18 then
    raise exception 'A (no credit) must be unchanged at 18';
  end if;

  -- season totals include credits from earlier rounds
  if (select total_points from public.fixtures_stats where season_id = s and user_id = c and round_number = 14) <> 37 then
    raise exception 'C season total after round 14 must be 29 + 8 = 37';
  end if;
  if (select total_points from public.fixtures_stats where season_id = s and user_id = b and round_number = 14) <> 20 then
    raise exception 'B season total must be 4 + 9 + 7 = 20';
  end if;

  -- ranks recomputed with credits
  if (select overall_rank from public.fixtures_stats where season_id = s and user_id = c and round_number = 14) <> 1 then
    raise exception 'C (37) must now lead the season table';
  end if;

  -- lifetime: credits add to points only, accuracy counts untouched
  if (select points from public.fixtures_lifetime_stats where user_id = c) <> 37 then raise exception 'C lifetime points must include the credit'; end if;
  if (select correct_results from public.fixtures_lifetime_stats where user_id = c) <> 0 then raise exception 'credits must not count as correct results'; end if;
  if (select submissions from public.fixtures_lifetime_stats where user_id = c) <> 2 then raise exception 'credits must not count as submissions'; end if;

  raise notice 'PASS: credits reach round points, season totals, ranks and lifetime points; accuracy untouched; idempotent';
end
$$;

-- Reversible: deleting the credits and recomputing restores the original standings.
delete from public.fixtures_point_adjustments where reason = 'test outage';
select public.update_fixtures_round_stats('00000000-0000-0000-0000-00000000000f', 13);
select public.update_fixtures_round_stats('00000000-0000-0000-0000-00000000000f', 14);
do $$
begin
  if (select points from public.fixtures_stats where user_id = '00000000-0000-0000-0000-0000000000bb' and round_number = 14) <> 9 then
    raise exception 'removing credits must restore the original points';
  end if;
  raise notice 'PASS: credits are reversible';
end
$$;

-- App users cannot see or write adjustments.
set role authenticated;
do $$
begin
  if (select count(*) from public.fixtures_point_adjustments) <> 0 then raise exception 'app users must not read adjustments'; end if;
  raise notice 'PASS: adjustments hidden from app users';
exception when insufficient_privilege then
  raise notice 'PASS: adjustments hidden from app users';
end
$$;
reset role;
