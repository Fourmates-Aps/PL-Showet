-- Deadline reminder: count "the last three rounds" by date, not by number.
--
-- The "you forgot your predictions" push goes to people who played in the last
-- three rounds. That was counted by round number inside one season, and numbers
-- restart at 1 every season. So in round 1 only people who had already guessed
-- in round 1 qualified, and everyone who forgot got nothing. Skipping round 1
-- also meant no reminder in round 2.
--
-- By date, round 1 also looks at the last two rounds of the season before it.
-- Inside a season nothing changes. Everything else is the live version of
-- 2 Jan 2027. Safe to run in the Supabase SQL editor, at any time.

CREATE OR REPLACE FUNCTION public.get_user_ids_for_deadline_by_round(_season_id uuid, _round_number smallint)
 RETURNS TABLE(user_id uuid, expo_push_tokens text[], is_member boolean, has_submission boolean)
 LANGUAGE sql
 STABLE
AS $function$
  SELECT DISTINCT
    n.user_id,
    n.expo_push_tokens,
    (p.is_member OR p.is_legacy_member) AS is_member,
    EXISTS (
      SELECT 1
      FROM public.fixtures_submissions fs
      JOIN public.fixtures_matches fm ON fs.match_id = fm.id
      WHERE fm.season_id = _season_id
        AND fm.round_number = _round_number
        AND fs.user_id = n.user_id
    ) AS has_submission
  FROM public.notifications n
  JOIN public.profiles p ON p.id = n.user_id
  WHERE 
    (
      -- Members that have the 'fixtures_deadline' setting enabled
      (n.fixtures_deadline AND (p.is_member OR p.is_legacy_member)) OR
      -- Non-members that have the 'promotional' setting enabled
      (n.promotional AND NOT p.is_member AND NOT p.is_legacy_member)
    )
    AND n.expo_push_tokens IS NOT NULL
    -- Played in at least one of the last 3 rounds incl. this one, also across seasons
    AND EXISTS (
      SELECT 1
      FROM public.fixtures_submissions fs
      JOIN public.fixtures_matches fm ON fs.match_id = fm.id
      WHERE fs.user_id = n.user_id
        AND fm.round_id IN (
          SELECT r.id
          FROM public.fixtures_rounds r
          WHERE r.starts_at <= (
            SELECT this.starts_at
            FROM public.fixtures_rounds this
            WHERE this.season_id = _season_id AND this.number = _round_number
          )
          ORDER BY r.starts_at DESC
          LIMIT 3
        )
    );
$function$;
