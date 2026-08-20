-- Match prediction stats: drop the "match must have started" gate.
--
-- The original version (20260819090000_match_prediction_stats.sql) only answered
-- once a match had kicked off, mirroring the existing
-- "Members can view other submissions when match open" policy — the intent being
-- that nobody could look up the popular pick while they could still change their
-- own guess.
--
-- Product decision (client, 20 Aug 2026): the stats should be visible at all
-- times, including before kick-off. The trade-off was raised and accepted. Please
-- do not "restore" the gate without checking with them first.
--
-- What is NOT relaxed:
--   • Members only. Stats remain a paid feature, enforced here and not merely
--     hidden in the UI.
--   • Counts only. This never returns a row that can be traced to a person, so
--     the RLS policy protecting individual predictions is untouched — a member
--     still cannot see WHO guessed what before kick-off, only how many.
create or replace function public.get_match_prediction_stats(_match_id uuid)
returns table (
  total bigint,
  home_wins bigint,
  draws bigint,
  away_wins bigint,
  top_home integer,
  top_away integer,
  top_count bigint
)
language sql
stable
security definer
set search_path to 'public'
as $$
  with allowed as (
    select 1
    from public.fixtures_matches m
    join public.profiles p on p.id = (select auth.uid())
    where m.id = _match_id
      and (p.is_member or p.is_legacy_member)
  ),
  subs as (
    select s.home_score, s.away_score
    from public.fixtures_submissions s
    where s.match_id = _match_id
      and exists (select 1 from allowed)
  ),
  -- Ties broken by the higher-scoring line so the "most popular" result is
  -- stable between calls rather than flipping between equally-picked scores.
  top as (
    select subs.home_score, subs.away_score, count(*) as c
    from subs
    group by subs.home_score, subs.away_score
    order by c desc, subs.home_score desc, subs.away_score desc
    limit 1
  )
  select
    (select count(*) from subs),
    (select count(*) from subs where home_score > away_score),
    (select count(*) from subs where home_score = away_score),
    (select count(*) from subs where home_score < away_score),
    (select top.home_score from top),
    (select top.away_score from top),
    coalesce((select top.c from top), 0);
$$;

comment on function public.get_match_prediction_stats(uuid) is
  'Aggregate prediction counts for one match. Members only. Visible at all times, including before kick-off (product decision, Aug 2026). Returns counts only — never individual predictions.';
