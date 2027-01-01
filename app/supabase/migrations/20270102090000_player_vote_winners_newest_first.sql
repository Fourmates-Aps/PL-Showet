-- Player of the Week winners: newest first, by date instead of round number.
--
-- Round numbers restart at 1 every season and the app shows the first row as
-- this week's winner. Sorted by number, the winner of round 1 of a new season
-- lands below round 19 of the old one, and the page keeps showing last season's
-- final winner at the top until the new season reaches round 20.
--
-- Only the ORDER BY changes. Safe to run in the Supabase SQL editor.

create or replace function public.get_player_vote_winners()
returns table (
  round_id uuid,
  round_number integer,
  player_id uuid,
  name text,
  club text,
  jersey_number integer,
  image_url text,
  votes bigint,
  total_votes bigint
)
language sql
stable
security definer
set search_path to 'public'
as $function$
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
  ),
  totals as (
    select v.round_id, count(*) as total_votes
    from public.fixtures_player_votes v
    group by v.round_id
  )
  select
    t.round_id,
    r.number::int as round_number,
    t.player_id,
    t.name,
    t.club,
    t.jersey_number,
    t.image_url,
    t.votes,
    coalesce(tt.total_votes, 0) as total_votes
  from tallies t
  join public.fixtures_rounds r on r.id = t.round_id
  left join totals tt on tt.round_id = t.round_id
  where t.rn = 1
    and t.votes > 0
    and exists (select 1 from allowed)
    -- Concluded only: NOT currently open within its window.
    and not (r.player_vote_open and (r.player_vote_closes_at is null or now() <= r.player_vote_closes_at))
  order by r.starts_at desc;
$function$;
