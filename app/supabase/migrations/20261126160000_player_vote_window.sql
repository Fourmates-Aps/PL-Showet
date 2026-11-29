-- Player of the Week — time-boxed vote window. The vote opens for 24h then
-- closes on its own: "open" means player_vote_open = true AND now() <= closes_at,
-- so no auto-close job is needed — the window just lapses. Idempotent.

alter table public.fixtures_rounds
  add column if not exists player_vote_closes_at timestamptz;

-- Voting allowed only while open AND inside the time window, by a member, for a
-- candidate of that round. Replaces the member-gate policies with the added
-- now() <= closes_at check.
drop policy if exists "insert_valid_player_vote" on public.fixtures_player_votes;
create policy "insert_valid_player_vote" on public.fixtures_player_votes
  for insert to authenticated with check (
    user_id = auth.uid()
    and exists (
      select 1 from public.profiles pr
      where pr.id = auth.uid() and (pr.is_member or pr.is_legacy_member)
    )
    and exists (
      select 1 from public.fixtures_rounds r
      where r.id = fixtures_player_votes.round_id
        and r.player_vote_open
        and (r.player_vote_closes_at is null or now() <= r.player_vote_closes_at)
    )
    and exists (
      select 1 from public.fixtures_round_players p
      where p.id = fixtures_player_votes.player_id and p.round_id = fixtures_player_votes.round_id
    )
  );

drop policy if exists "update_valid_player_vote" on public.fixtures_player_votes;
create policy "update_valid_player_vote" on public.fixtures_player_votes
  for update to authenticated
  using (user_id = auth.uid())
  with check (
    user_id = auth.uid()
    and exists (
      select 1 from public.profiles pr
      where pr.id = auth.uid() and (pr.is_member or pr.is_legacy_member)
    )
    and exists (
      select 1 from public.fixtures_rounds r
      where r.id = fixtures_player_votes.round_id
        and r.player_vote_open
        and (r.player_vote_closes_at is null or now() <= r.player_vote_closes_at)
    )
    and exists (
      select 1 from public.fixtures_round_players p
      where p.id = fixtures_player_votes.player_id and p.round_id = fixtures_player_votes.round_id
    )
  );
