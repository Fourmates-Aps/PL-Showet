-- ============================================================================
-- Fixtures guesses batch — part 2: run AFTER the migration
-- 20261207120000_skip_closed_match_submissions.sql. Raises on the first failure.
-- ============================================================================

-- A guess the user saved earlier on the 12:30 game (before kickoff).
set role service_role;
insert into public.fixtures_submissions (user_id, match_id, home_score, away_score)
values ('00000000-0000-0000-0000-0000000000ee', '00000000-0000-0000-0000-0000000000a2', 1, 1);
reset role;

set role authenticated;
set request.jwt.claim.sub = '00000000-0000-0000-0000-0000000000ee';

-- 1. The same batch that failed in part 1 (plus a postponed game) now saves the
--    open matches and quietly skips the closed ones.
insert into public.fixtures_submissions (user_id, match_id, home_score, away_score) values
  (auth.uid(), '00000000-0000-0000-0000-0000000000a1', 1, 0),
  (auth.uid(), '00000000-0000-0000-0000-0000000000a2', 9, 9),
  (auth.uid(), '00000000-0000-0000-0000-0000000000a3', 3, 3),
  (auth.uid(), '00000000-0000-0000-0000-0000000000a4', 0, 1)
on conflict (user_id, match_id) do update
  set home_score = excluded.home_score, away_score = excluded.away_score;

do $$
declare
  n int;
begin
  select count(*) into n from public.fixtures_submissions
  where match_id in ('00000000-0000-0000-0000-0000000000a1', '00000000-0000-0000-0000-0000000000a4');
  if n <> 2 then raise exception 'expected both open matches saved, got %', n; end if;

  if exists (select 1 from public.fixtures_submissions where match_id = '00000000-0000-0000-0000-0000000000a3') then
    raise exception 'postponed match must not be saved';
  end if;

  if (select home_score from public.fixtures_submissions where match_id = '00000000-0000-0000-0000-0000000000a2') <> 1 then
    raise exception 'kicked-off match guess must keep its pre-kickoff value (1-1)';
  end if;

  raise notice 'PASS: batch saves open matches, skips kicked-off/postponed ones, no error';
end
$$;

-- 2. Editing an open guess still works; a direct UPDATE of a closed one is a
--    silent no-op (it used to be an RLS error).
update public.fixtures_submissions set home_score = 4 where match_id = '00000000-0000-0000-0000-0000000000a1';
update public.fixtures_submissions set home_score = 7 where match_id = '00000000-0000-0000-0000-0000000000a2';
do $$
begin
  if (select home_score from public.fixtures_submissions where match_id = '00000000-0000-0000-0000-0000000000a1') <> 4 then
    raise exception 'editing an open guess must work';
  end if;
  if (select home_score from public.fixtures_submissions where match_id = '00000000-0000-0000-0000-0000000000a2') <> 1 then
    raise exception 'editing a kicked-off guess must be ignored';
  end if;
  raise notice 'PASS: open guesses editable, closed guesses frozen';
end
$$;

-- 3. RLS is still the authority: a user cannot write someone else's guess.
do $$
begin
  begin
    insert into public.fixtures_submissions (user_id, match_id, home_score, away_score)
    values ('00000000-0000-0000-0000-0000000000ff', '00000000-0000-0000-0000-0000000000a1', 5, 5);
    raise exception 'writing another user''s guess must be rejected';
  exception when insufficient_privilege then
    raise notice 'PASS: RLS still blocks writing other users'' guesses';
  end;
end
$$;

-- 4. Users still cannot set their own points.
do $$
begin
  if (select points from public.fixtures_submissions where match_id = '00000000-0000-0000-0000-0000000000a1') <> 0 then
    raise exception 'points must stay server-controlled';
  end if;
  raise notice 'PASS: points stay server-controlled';
end
$$;

reset role;
reset request.jwt.claim.sub;

-- 5. Service role (scoring, admin corrections) is not filtered.
set role service_role;
update public.fixtures_submissions set home_score = 2, points = 3
where user_id = '00000000-0000-0000-0000-0000000000ee' and match_id = '00000000-0000-0000-0000-0000000000a2';
do $$
begin
  if (select home_score from public.fixtures_submissions where match_id = '00000000-0000-0000-0000-0000000000a2') <> 2 then
    raise exception 'service role must still correct guesses on closed matches';
  end if;
  raise notice 'PASS: service role (scoring/corrections) unaffected';
end
$$;
reset role;

-- 6. A half-filled guess is skipped; the complete guesses in the batch still save.
set role authenticated;
set request.jwt.claim.sub = '00000000-0000-0000-0000-0000000000dd';
insert into public.fixtures_submissions (user_id, match_id, home_score, away_score) values
  (auth.uid(), '00000000-0000-0000-0000-0000000000a1', 2, 1),
  (auth.uid(), '00000000-0000-0000-0000-0000000000a4', 3, null)
on conflict (user_id, match_id) do update
  set home_score = excluded.home_score, away_score = excluded.away_score;
do $$
begin
  if not exists (select 1 from public.fixtures_submissions where user_id = auth.uid() and match_id = '00000000-0000-0000-0000-0000000000a1') then
    raise exception 'the complete guess must be saved even when another row is half-filled';
  end if;
  if exists (select 1 from public.fixtures_submissions where user_id = auth.uid() and match_id = '00000000-0000-0000-0000-0000000000a4') then
    raise exception 'the half-filled guess must be skipped, not stored';
  end if;
  raise notice 'PASS: half-filled guess skipped, complete guesses saved';
end
$$;
reset role;
reset request.jwt.claim.sub;
