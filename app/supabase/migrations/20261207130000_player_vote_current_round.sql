-- Player of the Week: the app couldn't see the open vote.
--
-- The app finds "which vote to show" by reading EVERY row of
-- fixtures_round_players (select round_id, no filter, no order). PostgREST caps
-- responses at 1000 rows and each round has ~590 candidates. From the third
-- round with candidates onward, the newest round's rows fell past the cap: the
-- app only ever saw rounds 12+13, never round 14, so it showed round 13 as
-- "voting closed" while round 14's vote was open (0 votes in the first 7 hours).
--
-- Fix: app users can read candidates of the CURRENT vote round only — the open
-- one, or else the most recent round that had a vote. The app's scan becomes one
-- round (<1000 rows) and is always the right round. This fixes every installed
-- app version immediately. Unaffected: the vote grid / winners / participants
-- RPCs (SECURITY DEFINER), admin (service role), and voting itself (only allowed
-- on the open round, which is the current round). Idempotent.

create or replace function public.current_player_vote_round_id()
returns uuid
language sql
stable
security definer
set search_path = public
as $$
  select r.id
  from public.fixtures_rounds r
  where r.player_vote_closes_at is not null
    and exists (select 1 from public.fixtures_round_players p where p.round_id = r.id)
  -- open vote first; otherwise the latest vote window (season-agnostic — round
  -- numbers restart every season, vote windows don't)
  order by (r.player_vote_open and r.player_vote_closes_at > now()) desc,
           r.player_vote_closes_at desc
  limit 1
$$;

revoke all on function public.current_player_vote_round_id() from public;
grant execute on function public.current_player_vote_round_id() to authenticated, service_role;

drop policy if exists read_round_players on public.fixtures_round_players;
create policy read_round_players on public.fixtures_round_players
  for select to authenticated
  using (round_id = (select public.current_player_vote_round_id()));
