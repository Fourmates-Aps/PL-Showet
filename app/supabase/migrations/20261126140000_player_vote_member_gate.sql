-- Player of the Week — gate the vote WRITE path on membership.
--
-- The vote is a members-only perk and the tally RPC already gates on membership,
-- but the insert/update RLS policies only checked auth + vote-open + valid
-- candidate, so a non-member could cast a vote via a direct API call. Add the
-- same membership check to both WITH CHECK clauses (and qualify the row columns),
-- and count only member votes in the tally. Idempotent.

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
      where r.id = fixtures_player_votes.round_id and r.player_vote_open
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
      where r.id = fixtures_player_votes.round_id and r.player_vote_open
    )
    and exists (
      select 1 from public.fixtures_round_players p
      where p.id = fixtures_player_votes.player_id and p.round_id = fixtures_player_votes.round_id
    )
  );

-- Count only member votes in the tally (defence in depth; same signature, so a
-- plain replace is fine).
create or replace function public.get_round_player_vote_stats(_round_id uuid)
returns table (
  player_id            uuid,
  sportmonks_player_id integer,
  name                 text,
  club                 text,
  "position"           text,
  jersey_number        integer,
  image_url            text,
  votes                bigint,
  is_my_pick           boolean
)
language sql
stable
security definer
set search_path to 'public'
as $$
  with allowed as (
    select 1
    from public.profiles p
    where p.id = (select auth.uid())
      and (p.is_member or p.is_legacy_member)
  ),
  my as (
    select v.player_id
    from public.fixtures_player_votes v
    where v.round_id = _round_id
      and v.user_id = (select auth.uid())
  ),
  counts as (
    select v.player_id, count(*) as votes
    from public.fixtures_player_votes v
    join public.profiles pr on pr.id = v.user_id and (pr.is_member or pr.is_legacy_member)
    where v.round_id = _round_id
    group by v.player_id
  )
  select
    rp.id,
    rp.sportmonks_player_id,
    rp.name,
    rp.club,
    rp.position,
    rp.jersey_number,
    rp.image_url,
    coalesce(c.votes, 0) as votes,
    (rp.id = (select player_id from my)) as is_my_pick
  from public.fixtures_round_players rp
  left join counts c on c.player_id = rp.id
  where rp.round_id = _round_id
    and exists (select 1 from allowed)
  order by coalesce(c.votes, 0) desc, rp.jersey_number nulls last, rp.name;
$$;

grant execute on function public.get_round_player_vote_stats(uuid) to authenticated, service_role;
