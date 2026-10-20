-- Make get_user_ids_for_round_summary fast enough to run inside the statement
-- timeout.
--
-- The original body joined notifications -> profiles -> fixtures_submissions ->
-- fixtures_matches and de-duplicated with DISTINCT. fixtures_submissions has
-- >1M rows, so the join fans every recipient out to one row per submission in
-- the round before DISTINCT collapses them again — enough to hit the statement
-- timeout (57014) now that the overload ambiguity is gone.
--
-- Rewrite: keep notifications -> profiles (one row per user) and test round
-- participation with EXISTS, which stops at the first matching submission per
-- user. No fan-out, no DISTINCT. Same result set, same signature.

create or replace function public.get_user_ids_for_round_summary(_season_id uuid, _round_number integer)
 returns table(user_id uuid, expo_push_tokens text[])
 language sql
 stable
as $function$
  select n.user_id, n.expo_push_tokens
  from notifications n
  join profiles p on p.id = n.user_id
  where (p.is_member = true or p.is_legacy_member = true)
    and n.fixtures_new_round = true
    and n.expo_push_tokens is not null
    and exists (
      select 1
      from fixtures_submissions fs
      join fixtures_matches fm on fm.id = fs.match_id
      where fs.user_id = n.user_id
        and fm.season_id = _season_id
        and fm.round_number = _round_number
    );
$function$;
