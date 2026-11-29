-- Player of the Week — add jersey number to candidates (the vote card is
-- number-centric) and surface it + position in the tally RPC. Idempotent.

alter table public.fixtures_round_players
  add column if not exists jersey_number integer;

-- Return type changes (added jersey_number), so replace can't widen it in place.
drop function if exists public.get_round_player_vote_stats(uuid);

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
