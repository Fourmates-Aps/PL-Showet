-- Custom push notifications broke with "type \"Club\" does not exist".
--
-- 20260820160000_clubs_table.sql moved profiles.fan_of off the public."Club"
-- enum onto text and dropped the enum. But get_user_ids_for_custom_notification
-- still cast its club argument to that enum (`club::"Club"`), so every send from
-- the admin panel now fails at execution time.
--
-- fan_of and the club argument are both text now, so the cast is gone and the
-- two are compared directly. Behaviour is otherwise identical.
CREATE OR REPLACE FUNCTION public.get_user_ids_for_custom_notification(type text DEFAULT NULL::text, club text DEFAULT NULL::text)
 RETURNS TABLE(user_id uuid, expo_push_tokens text[])
 LANGUAGE sql
 STABLE
AS $function$
  SELECT DISTINCT n.user_id, n.expo_push_tokens
  FROM notifications n
  JOIN profiles p ON p.id = n.user_id
  WHERE n.expo_push_tokens IS NOT NULL
    -- If club is NULL, match all rows regardless of p.fan_of; otherwise filter by club code.
    AND (
      club IS NULL
      OR p.fan_of = club
    )
    -- Filter by type parameter
    AND (
      (type IS NULL)
      OR (type = 'new_episode' AND n.new_episode = TRUE)
      OR (type = 'promotional' AND n.promotional = TRUE)
    )
$function$
;
