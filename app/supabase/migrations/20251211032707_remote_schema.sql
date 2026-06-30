drop trigger if exists "trg_follow_counts" on "public"."follows";

drop policy "select_own_submissions" on "public"."fixtures_submissions";

drop policy "insert_valid_submission" on "public"."fixtures_submissions";

drop policy "update_valid_submission" on "public"."fixtures_submissions";

drop function if exists "public"."update_follow_counts"();

alter table "public"."config" add column "shouldDisplayProfileSubmissions" boolean not null default false;

alter table "public"."fixtures_seasons" add column "name" text not null;

set check_function_bodies = off;

CREATE OR REPLACE FUNCTION public.get_user_ids_for_custom_notification(type text DEFAULT 'new_episode'::text, club text DEFAULT NULL::text)
 RETURNS TABLE(user_id uuid, expo_push_tokens text[])
 LANGUAGE sql
 STABLE
AS $function$
  SELECT DISTINCT n.user_id, n.expo_push_tokens
  FROM notifications n
  JOIN profiles p ON p.id = n.user_id
  WHERE n.expo_push_tokens IS NOT NULL 
    -- If club is NULL, match all rows regardless of p.fan_of; otherwise, filter by the enum value
    AND (
      club IS NULL
      OR p.fan_of = club::"Club"
    )
    -- Filter by type parameter
    AND (
      (type = 'new_episode' AND n.new_episode = TRUE)
      OR (type = 'promotional' AND n.promotional = TRUE)
    )
$function$
;

CREATE OR REPLACE FUNCTION public.recalculate_follow_counts()
 RETURNS void
 LANGUAGE plpgsql
AS $function$
BEGIN
  -- Reset all counts to zero first (important if data was deleted)
  UPDATE profiles
  SET followers = 0,
      following = 0;

  -- Recalculate follower (how many people follow this profile)
  UPDATE profiles p
  SET followers = sub.count
  FROM (
    SELECT following_id AS profile_id, COUNT(*) AS count
    FROM follows
    GROUP BY following_id
  ) AS sub
  WHERE p.id = sub.profile_id;

  -- Recalculate following (how many profiles this user follows)
  UPDATE profiles p
  SET following = sub.count
  FROM (
    SELECT follower_id AS profile_id, COUNT(*) AS count
    FROM follows
    GROUP BY follower_id
  ) AS sub
  WHERE p.id = sub.profile_id;
END;
$function$
;


  create policy "view"
  on "public"."fixtures_submissions"
  as permissive
  for select
  to authenticated
using ((user_id = auth.uid()));



  create policy "insert_valid_submission"
  on "public"."fixtures_submissions"
  as permissive
  for insert
  to public
with check (((user_id = auth.uid()) AND (EXISTS ( SELECT 1
   FROM public.fixtures_matches m
  WHERE ((m.id = fixtures_submissions.match_id) AND (m.state = 1))))));



  create policy "update_valid_submission"
  on "public"."fixtures_submissions"
  as permissive
  for update
  to public
using ((user_id = auth.uid()))
with check (((user_id = auth.uid()) AND (EXISTS ( SELECT 1
   FROM public.fixtures_matches m
  WHERE ((m.id = fixtures_submissions.match_id) AND (m.state = 1))))));



