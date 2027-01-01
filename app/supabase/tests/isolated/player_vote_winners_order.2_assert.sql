-- ============================================================================
-- Player of the Week winners — part 2: run AFTER the migration
-- 20270102090000_player_vote_winners_newest_first.sql.
-- ============================================================================

set request.jwt.claim.sub = '00000000-0000-0000-0000-0000000000ee';

do $$
declare _order int[];
begin
  select array_agg(round_number) into _order from public.get_player_vote_winners();
  -- The app shows the first row as this week's winner and the rest as earlier ones.
  if _order is distinct from array[1, 19, 18] then
    raise exception 'newest winner must come first across seasons, got rounds %', _order;
  end if;
  raise notice 'PASS: the newest winner comes first, also after round numbers restart';

  if (select count(*) from public.get_player_vote_winners() where total_votes = 1 and votes = 1) <> 3 then
    raise exception 'vote totals changed';
  end if;
  raise notice 'PASS: votes and totals are unchanged';
end $$;

reset request.jwt.claim.sub;
do $$
begin
  if exists (select 1 from public.get_player_vote_winners()) then raise exception 'non-members must still get nothing'; end if;
  raise notice 'PASS: still members only';
end $$;
