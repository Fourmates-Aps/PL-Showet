-- ============================================================================
-- Player of the Week — part 2: run AFTER the migration
-- 20261207130000_player_vote_current_round.sql. Raises on the first failure.
-- ============================================================================

set role authenticated;
set request.jwt.claim.sub = '00000000-0000-0000-0000-0000000000ee';

-- 1. The app's exact query now returns the open round, whole, under the cap.
do $$
declare
  rounds int;
  rows_14 int;
begin
  select count(distinct round_id), count(*) filter (where round_id = '00000000-0000-0000-0000-000000000014')
    into rounds, rows_14
  from (select round_id from public.fixtures_round_players limit 1000) app_view;

  if rows_14 <> 592 then raise exception 'expected all 592 round-14 candidates, got %', rows_14; end if;
  if rounds <> 1 then raise exception 'expected only the current vote round, got % rounds', rounds; end if;
  raise notice 'PASS: app sees exactly the open round 14 (592 candidates, under the 1000-row cap)';
end
$$;

-- 2. Voting on the open round still works (the vote policy reads candidates
--    through this table's RLS).
insert into public.fixtures_player_votes (user_id, round_id, player_id)
select auth.uid(), '00000000-0000-0000-0000-000000000014', id
from public.fixtures_round_players where round_id = '00000000-0000-0000-0000-000000000014' limit 1;
do $$
begin
  if not exists (select 1 from public.fixtures_player_votes where round_id = '00000000-0000-0000-0000-000000000014') then
    raise exception 'vote on the open round must be saved';
  end if;
  raise notice 'PASS: members can still vote on the open round';
end
$$;

reset role;
reset request.jwt.claim.sub;

-- 3. When the vote closes, the app falls back to the latest round that had a
--    vote (to show its result) — still exactly one round.
update public.fixtures_rounds set player_vote_open = false, player_vote_closes_at = now() - interval '1 minute'
where number = 14;
set role authenticated;
set request.jwt.claim.sub = '00000000-0000-0000-0000-0000000000ee';
do $$
begin
  if (select array_agg(distinct round_id) from public.fixtures_round_players)
     <> array['00000000-0000-0000-0000-000000000014'::uuid] then
    raise exception 'after close, the app must see the latest voted round (14) only';
  end if;
  raise notice 'PASS: after close the app shows the latest voted round';
end
$$;
reset role;
reset request.jwt.claim.sub;

-- 4. A later round with no candidates yet (round 15) never hides the last result.
do $$
begin
  if public.current_player_vote_round_id() <> '00000000-0000-0000-0000-000000000014' then
    raise exception 'a round without candidates must never become the current vote round';
  end if;
  raise notice 'PASS: round 15 (no candidates yet) does not hijack the current round';
end
$$;

-- 5. Service role (admin, sync) still reads every round.
set role service_role;
do $$
begin
  if (select count(distinct round_id) from public.fixtures_round_players) <> 3 then
    raise exception 'service role must still read all rounds';
  end if;
  raise notice 'PASS: service role unaffected';
end
$$;
reset role;
