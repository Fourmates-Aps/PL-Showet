-- Player of the Week winners: only rounds whose vote has CONCLUDED (closed, or
-- past its 24h window). A round whose vote is still open has a live leader, not
-- a final winner, so it's excluded until it closes. Same signature → replace.

create or replace function public.get_player_vote_winners()
returns table (
  round_id      uuid,
  round_number  integer,
  player_id     uuid,
  name          text,
  club          text,
  jersey_number integer,
  image_url     text,
  votes         bigint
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
  tallies as (
    select
      rp.round_id,
      rp.id as player_id,
      rp.name,
      rp.club,
      rp.jersey_number,
      rp.image_url,
      count(v.user_id) as votes,
      row_number() over (
        partition by rp.round_id
        order by count(v.user_id) desc, rp.jersey_number nulls last, rp.name
      ) as rn
    from public.fixtures_round_players rp
    left join public.fixtures_player_votes v on v.player_id = rp.id and v.round_id = rp.round_id
    group by rp.round_id, rp.id, rp.name, rp.club, rp.jersey_number, rp.image_url
  )
  select
    t.round_id,
    r.number::int as round_number,
    t.player_id,
    t.name,
    t.club,
    t.jersey_number,
    t.image_url,
    t.votes
  from tallies t
  join public.fixtures_rounds r on r.id = t.round_id
  where t.rn = 1
    and t.votes > 0
    and exists (select 1 from allowed)
    -- Concluded only: NOT currently open within its window.
    and not (r.player_vote_open and (r.player_vote_closes_at is null or now() <= r.player_vote_closes_at))
  order by r.number desc;
$$;

grant execute on function public.get_player_vote_winners() to authenticated, service_role;
