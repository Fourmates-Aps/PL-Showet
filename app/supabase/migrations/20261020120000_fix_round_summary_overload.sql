-- Remove duplicate overload of get_user_ids_for_round_summary.
--
-- Migration 20260113092153 created TWO identical-bodied overloads:
--   get_user_ids_for_round_summary(uuid, integer)
--   get_user_ids_for_round_summary(uuid, smallint)
-- The `fixtures` edge function calls this rpc with a JSON number, which matches
-- both candidates, so PostgREST/Postgres cannot resolve the overload and returns
-- PGRST203 ("Could not choose the best candidate function"). That made the
-- round-summary push notification throw at the end of the fixtures run.
--
-- Keep the `integer` overload (JSON numbers resolve to integer) and drop the
-- redundant `smallint` one. fixtures_rounds.number is smallint, but it widens to
-- integer implicitly, so the remaining function covers every caller.

drop function if exists public.get_user_ids_for_round_summary(_season_id uuid, _round_number smallint);
