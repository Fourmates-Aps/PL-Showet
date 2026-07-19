drop trigger if exists "trg_join_league_for_host" on "public"."fixtures_leagues";

drop trigger if exists "trg_update_submission_points" on "public"."fixtures_matches";

drop trigger if exists "trigger_fixtures_new_round_notification" on "public"."fixtures_rounds";

drop trigger if exists "ignore_points_upsert_trigger" on "public"."fixtures_submissions";

drop trigger if exists "trg_update_fixtures_submissions_updated_at" on "public"."fixtures_submissions";

drop policy "insert_league_if_member_or_not_part_of_any_leagues" on "public"."fixtures_leagues";

drop policy "Members can view other submissions when match open" on "public"."fixtures_submissions";

drop policy "insert_valid_submission" on "public"."fixtures_submissions";

drop policy "update_valid_submission" on "public"."fixtures_submissions";

alter table "private"."fixtures_leagues_members" drop constraint "fixtures_leagues_members_league_id_fkey";

alter table "public"."content" drop constraint "content_collection_fkey";

alter table "public"."draws" drop constraint "draws_user_id_fkey";

alter table "public"."fixtures_leagues" drop constraint "fixtures_leagues_defending_champion_pl_fkey";

alter table "public"."fixtures_matches" drop constraint "fixtures_matches_round_id_fkey";

alter table "public"."fixtures_matches" drop constraint "fixtures_matches_season_id_fkey";

alter table "public"."fixtures_matches" drop constraint "fixtures_matches_season_round_fkey";

alter table "public"."fixtures_prizes" drop constraint "fixtures_prizes_season_round_fkey";

alter table "public"."fixtures_rounds" drop constraint "fixtures_rounds_season_id_fkey";

alter table "public"."fixtures_seasons" drop constraint "fixtures_seasons_tournament_id_fkey";

alter table "public"."fixtures_stats" drop constraint "fixtures_stats_season_round_fkey";

alter table "public"."fixtures_stats" drop constraint "fixtures_stats_user_id_fkey";

alter table "public"."fixtures_submissions" drop constraint "fixtures_submissions_match_id_fkey";

alter table "public"."fixtures_submissions" drop constraint "fixtures_submissions_user_id_fkey";

alter table "public"."fixtures_tournaments" drop constraint "fixtures_tournaments_defending_champion_fkey";

alter table "public"."follows" drop constraint "follows_follower_id_fkey";

alter table "public"."follows" drop constraint "follows_following_id_fkey";

alter table "public"."notifications" drop constraint "notifications_user_id_fkey1";

drop function if exists "private"."draw_winner"(_type "DrawType");

drop function if exists "public"."get_user_ids_for_round_summary_by_round_id"(_round_id uuid);

drop function if exists "public"."update_expo_push_token"(_user_id uuid, _token text, _method push_token_method);

drop view if exists "public"."admin_stats_fixtures_rounds";

drop view if exists "public"."admin_stats_profiles_fan_of";

drop materialized view if exists "public"."fixtures_current_round_leaderboard";

drop materialized view if exists "public"."fixtures_leaderboard";

drop materialized view if exists "public"."fixtures_lifetime_stats";

alter table "public"."config" alter column "environment" set data type public."Environment" using "environment"::text::public."Environment";

alter table "public"."content" alter column "content_type" set default 'Video'::public."ContentType";

alter table "public"."content" alter column "content_type" set data type public."ContentType" using "content_type"::text::public."ContentType";

alter table "public"."content" alter column "orientation" set default 'Portrait'::public."Orientation";

alter table "public"."content" alter column "orientation" set data type public."Orientation" using "orientation"::text::public."Orientation";

alter table "public"."content" alter column "type" set data type public."DisplayType" using "type"::text::public."DisplayType";

alter table "public"."draws" alter column "id" set default nextval('public.draws_id_seq'::regclass);

alter table "public"."draws" alter column "type" set default 'Weekly'::public."DrawType";

alter table "public"."draws" alter column "type" set data type public."DrawType" using "type"::text::public."DrawType";

alter table "public"."profiles" alter column "fan_of" set data type public."Club" using "fan_of"::text::public."Club";

alter table "private"."fixtures_leagues_members" add constraint "fixtures_leagues_members_league_id_fkey" FOREIGN KEY (league_id) REFERENCES public.fixtures_leagues(id) ON UPDATE CASCADE ON DELETE CASCADE not valid;

alter table "private"."fixtures_leagues_members" validate constraint "fixtures_leagues_members_league_id_fkey";

alter table "public"."content" add constraint "content_collection_fkey" FOREIGN KEY (collection) REFERENCES public.collections(id) ON UPDATE CASCADE ON DELETE SET DEFAULT not valid;

alter table "public"."content" validate constraint "content_collection_fkey";

alter table "public"."draws" add constraint "draws_user_id_fkey" FOREIGN KEY (user_id) REFERENCES public.profiles(id) ON DELETE CASCADE not valid;

alter table "public"."draws" validate constraint "draws_user_id_fkey";

alter table "public"."fixtures_leagues" add constraint "fixtures_leagues_defending_champion_pl_fkey" FOREIGN KEY (defending_champion_pl) REFERENCES public.profiles(id) ON UPDATE CASCADE ON DELETE SET NULL not valid;

alter table "public"."fixtures_leagues" validate constraint "fixtures_leagues_defending_champion_pl_fkey";

alter table "public"."fixtures_matches" add constraint "fixtures_matches_round_id_fkey" FOREIGN KEY (round_id) REFERENCES public.fixtures_rounds(id) ON UPDATE CASCADE ON DELETE CASCADE not valid;

alter table "public"."fixtures_matches" validate constraint "fixtures_matches_round_id_fkey";

alter table "public"."fixtures_matches" add constraint "fixtures_matches_season_id_fkey" FOREIGN KEY (season_id) REFERENCES public.fixtures_seasons(id) ON UPDATE CASCADE ON DELETE CASCADE not valid;

alter table "public"."fixtures_matches" validate constraint "fixtures_matches_season_id_fkey";

alter table "public"."fixtures_matches" add constraint "fixtures_matches_season_round_fkey" FOREIGN KEY (season_id, round_number) REFERENCES public.fixtures_rounds(season_id, number) ON UPDATE CASCADE ON DELETE RESTRICT not valid;

alter table "public"."fixtures_matches" validate constraint "fixtures_matches_season_round_fkey";

alter table "public"."fixtures_prizes" add constraint "fixtures_prizes_season_round_fkey" FOREIGN KEY (season_id, round_number) REFERENCES public.fixtures_rounds(season_id, number) ON UPDATE CASCADE ON DELETE RESTRICT not valid;

alter table "public"."fixtures_prizes" validate constraint "fixtures_prizes_season_round_fkey";

alter table "public"."fixtures_rounds" add constraint "fixtures_rounds_season_id_fkey" FOREIGN KEY (season_id) REFERENCES public.fixtures_seasons(id) ON UPDATE CASCADE ON DELETE CASCADE not valid;

alter table "public"."fixtures_rounds" validate constraint "fixtures_rounds_season_id_fkey";

alter table "public"."fixtures_seasons" add constraint "fixtures_seasons_tournament_id_fkey" FOREIGN KEY (tournament_id) REFERENCES public.fixtures_tournaments(id) ON UPDATE CASCADE ON DELETE CASCADE not valid;

alter table "public"."fixtures_seasons" validate constraint "fixtures_seasons_tournament_id_fkey";

alter table "public"."fixtures_stats" add constraint "fixtures_stats_season_round_fkey" FOREIGN KEY (season_id, round_number) REFERENCES public.fixtures_rounds(season_id, number) ON UPDATE CASCADE ON DELETE RESTRICT not valid;

alter table "public"."fixtures_stats" validate constraint "fixtures_stats_season_round_fkey";

alter table "public"."fixtures_stats" add constraint "fixtures_stats_user_id_fkey" FOREIGN KEY (user_id) REFERENCES public.profiles(id) ON UPDATE CASCADE ON DELETE CASCADE not valid;

alter table "public"."fixtures_stats" validate constraint "fixtures_stats_user_id_fkey";

alter table "public"."fixtures_submissions" add constraint "fixtures_submissions_match_id_fkey" FOREIGN KEY (match_id) REFERENCES public.fixtures_matches(id) ON UPDATE CASCADE ON DELETE RESTRICT not valid;

alter table "public"."fixtures_submissions" validate constraint "fixtures_submissions_match_id_fkey";

alter table "public"."fixtures_submissions" add constraint "fixtures_submissions_user_id_fkey" FOREIGN KEY (user_id) REFERENCES public.profiles(id) ON UPDATE CASCADE ON DELETE CASCADE not valid;

alter table "public"."fixtures_submissions" validate constraint "fixtures_submissions_user_id_fkey";

alter table "public"."fixtures_tournaments" add constraint "fixtures_tournaments_defending_champion_fkey" FOREIGN KEY (defending_champion) REFERENCES public.profiles(id) ON UPDATE CASCADE ON DELETE SET DEFAULT not valid;

alter table "public"."fixtures_tournaments" validate constraint "fixtures_tournaments_defending_champion_fkey";

alter table "public"."follows" add constraint "follows_follower_id_fkey" FOREIGN KEY (follower_id) REFERENCES public.profiles(id) ON DELETE CASCADE not valid;

alter table "public"."follows" validate constraint "follows_follower_id_fkey";

alter table "public"."follows" add constraint "follows_following_id_fkey" FOREIGN KEY (following_id) REFERENCES public.profiles(id) ON DELETE CASCADE not valid;

alter table "public"."follows" validate constraint "follows_following_id_fkey";

alter table "public"."notifications" add constraint "notifications_user_id_fkey1" FOREIGN KEY (user_id) REFERENCES public.profiles(id) ON UPDATE CASCADE ON DELETE CASCADE not valid;

alter table "public"."notifications" validate constraint "notifications_user_id_fkey1";

set check_function_bodies = off;

CREATE OR REPLACE FUNCTION private.draw_winner(_type public."DrawType")
 RETURNS uuid
 LANGUAGE plpgsql
AS $function$DECLARE
  winner_id UUID;
  winner_email TEXT;
BEGIN
  /* Makes sure this only runs once a month */
  IF _type = 'Monthly'
     AND NOT (EXTRACT(DAY FROM CURRENT_DATE) BETWEEN 22 AND 28) THEN
    RETURN NULL;
  END IF;

  SELECT p.id, u.email
  INTO winner_id, winner_email
  FROM public.profiles p
  INNER JOIN auth.users u ON u.id = p.id
  WHERE 
    (p.is_member = true OR p.is_legacy_member = true)
    AND u.email NOT LIKE '%@plshowet.dk%'
    AND u.email NOT LIKE '%@redmenfamily.dk%'
    AND u.email NOT LIKE '%@mortenkaltoft.com%'
    AND u.email <> 'steffenlbrandt@gmail.com'
    AND u.email <> 'no86@hotmail.com'
    AND u.email <> 'jonatanryinglarsen@gmail.com'
    AND NOT EXISTS (
      SELECT 1
      FROM public.draws d
      WHERE d.user_id = p.id AND d.type = _type
    )
  ORDER BY RANDOM()
  LIMIT 1;

  IF winner_id IS NOT NULL THEN
    INSERT INTO public.draws (user_id, type, email)
    VALUES (winner_id, _type, winner_email);
  END IF;

  RETURN winner_id;
END;$function$
;

CREATE OR REPLACE FUNCTION public.get_user_ids_for_round_summary(_season_id uuid, _round_number integer)
 RETURNS TABLE(user_id uuid, expo_push_tokens text[])
 LANGUAGE sql
 STABLE
AS $function$
  SELECT DISTINCT n.user_id, n.expo_push_tokens
  FROM notifications n
  JOIN profiles p ON p.id = n.user_id
  JOIN fixtures_submissions fs ON n.user_id = fs.user_id
  JOIN fixtures_matches fm ON fs.match_id = fm.id
  WHERE (p.is_member = TRUE OR p.is_legacy_member = TRUE)
    AND fm.season_id = _season_id
    AND fm.round_number = _round_number
    AND n.fixtures_new_round = TRUE
    AND n.expo_push_tokens IS NOT NULL;
$function$
;

CREATE OR REPLACE FUNCTION public.get_user_ids_for_round_summary(_season_id uuid, _round_number smallint)
 RETURNS TABLE(user_id uuid, expo_push_tokens text[])
 LANGUAGE sql
 STABLE
AS $function$
  SELECT DISTINCT n.user_id, n.expo_push_tokens
  FROM notifications n
  JOIN profiles p ON p.id = n.user_id
  JOIN fixtures_submissions fs ON n.user_id = fs.user_id
  JOIN fixtures_matches fm ON fs.match_id = fm.id
  WHERE (p.is_member = TRUE OR p.is_legacy_member = TRUE)
    AND fm.season_id = _season_id
    AND fm.round_number = _round_number
    AND n.fixtures_new_round = TRUE
    AND n.expo_push_tokens IS NOT NULL;
$function$
;

CREATE OR REPLACE FUNCTION public.update_expo_push_token(_user_id uuid, _token text, _method public.push_token_method)
 RETURNS text[]
 LANGUAGE plpgsql
AS $function$
DECLARE
  tokens text[];
BEGIN
  /* Unavailable due to RLS. Would be security flaw to allow users to override other users tokens */
  /*IF _method = 'add' THEN
    UPDATE notifications
    SET expo_push_tokens = array_remove(expo_push_tokens, _token)
    WHERE expo_push_tokens @> ARRAY[_token]
      AND user_id <> _user_id;
  END IF;*/

  SELECT expo_push_tokens INTO tokens
  FROM notifications
  WHERE user_id = _user_id
  FOR UPDATE;

  IF tokens IS NULL THEN
    tokens := ARRAY[]::text[];
  END IF;

  IF _method = 'add' THEN
    IF NOT tokens @> ARRAY[_token] THEN
      tokens := array_append(tokens, _token);
    END IF;
  ELSIF _method = 'remove' THEN
    tokens := array_remove(tokens, _token);
  ELSE
    RAISE EXCEPTION 'Invalid method: %', _method;
  END IF;

  IF array_length(tokens, 1) = 0 THEN
    tokens := NULL;
  END IF;

  UPDATE notifications
  SET expo_push_tokens = tokens
  WHERE user_id = _user_id;

  RETURN tokens;
END;
$function$
;

create or replace view "public"."admin_stats_fixtures_rounds" as  SELECT fr.id AS round_id,
    fr.season_id,
    fr.number AS round_number,
    COALESCE(fs.unique_submissions, (0)::bigint) AS submissions
   FROM (public.fixtures_rounds fr
     LEFT JOIN ( SELECT fm.round_id,
            count(DISTINCT fs_1.user_id) AS unique_submissions
           FROM (public.fixtures_submissions fs_1
             JOIN public.fixtures_matches fm ON ((fs_1.match_id = fm.id)))
          GROUP BY fm.round_id) fs ON ((fr.id = fs.round_id)));


create or replace view "public"."admin_stats_profiles_fan_of" as  SELECT profiles.fan_of AS club,
    count(*) AS total_profiles
   FROM public.profiles
  WHERE (profiles.fan_of IS NOT NULL)
  GROUP BY profiles.fan_of
  ORDER BY profiles.fan_of;


create materialized view "public"."fixtures_current_round_leaderboard" as  SELECT fs.user_id,
    sum(fs.points) AS total_points,
    rank() OVER (ORDER BY (sum(fs.points)) DESC) AS "position"
   FROM (public.fixtures_submissions fs
     JOIN public.fixtures_matches fm ON ((fs.match_id = fm.id)))
  WHERE ((fm.round_id = ( SELECT fr.id
           FROM public.fixtures_rounds fr
          WHERE (fr.starts_at < now())
          ORDER BY fr.number DESC
         LIMIT 1)) AND (fm.state > 1))
  GROUP BY fs.user_id;


create materialized view "public"."fixtures_leaderboard" as  SELECT fixtures_submissions.user_id,
    sum(fixtures_submissions.points) AS total_points,
    rank() OVER (ORDER BY (sum(fixtures_submissions.points)) DESC) AS "position"
   FROM public.fixtures_submissions
  GROUP BY fixtures_submissions.user_id;


create materialized view "public"."fixtures_lifetime_stats" as  SELECT fs.user_id,
    count(*) AS submissions,
    count(*) FILTER (WHERE (fs.points = ANY (ARRAY[9, 18]))) AS correct_results,
    count(*) FILTER (WHERE (fs.points >= 3)) AS correct_outcomes,
    sum(fs.points) AS points
   FROM (public.fixtures_submissions fs
     JOIN public.fixtures_matches fm ON ((fm.id = fs.match_id)))
  WHERE (fm.state = ANY (ARRAY[5, 7, 8]))
  GROUP BY fs.user_id;



  create policy "insert_league_if_member_or_not_part_of_any_leagues"
  on "public"."fixtures_leagues"
  as permissive
  for insert
  to public
with check (((EXISTS ( SELECT 1
   FROM public.profiles p
  WHERE ((p.id = auth.uid()) AND (p.is_member OR p.is_legacy_member)))) AND (host = auth.uid())));



  create policy "Members can view other submissions when match open"
  on "public"."fixtures_submissions"
  as permissive
  for select
  to authenticated
using (((user_id = ( SELECT auth.uid() AS uid)) OR ((EXISTS ( SELECT 1
   FROM public.fixtures_matches fm
  WHERE ((fm.id = fixtures_submissions.match_id) AND (fm.state <> ALL (ARRAY[(1)::smallint, (10)::smallint, (11)::smallint, (12)::smallint, (13)::smallint, (14)::smallint, (16)::smallint]))))) AND (EXISTS ( SELECT 1
   FROM public.profiles p
  WHERE ((p.id = ( SELECT auth.uid() AS uid)) AND ((p.is_member = true) OR (p.is_legacy_member = true))))))));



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


CREATE TRIGGER trg_join_league_for_host AFTER INSERT ON public.fixtures_leagues FOR EACH ROW EXECUTE FUNCTION public.trigger_join_league_for_host();

CREATE TRIGGER trg_update_submission_points AFTER UPDATE OF home_score, away_score, state ON public.fixtures_matches FOR EACH ROW EXECUTE FUNCTION public.trg_process_match_after_update();

-- CREATE TRIGGER trigger_fixtures_new_round_notification AFTER UPDATE ON public.fixtures_rounds FOR EACH ROW EXECUTE FUNCTION supabase_functions.http_request('https://cbcjdibvxujfpdkqnpsz.supabase.co/functions/v1/notify-fixtures-new-round', 'POST', '{"Content-type":"application/json","Authorization":"Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImNiY2pkaWJ2eHVqZnBka3FucHN6Iiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc0MTk0NjMxOCwiZXhwIjoyMDU3NTIyMzE4fQ.J53jpbAFhI5t22aegG3SfUnP3SSuIh30FAIr_vrd9xg","X-Cron-Secret":"cron_ad74bf81adcf1b19abdbff09ac8061ed1c2a053e1135b5ef0dcb22e338a7f794"}', '{}', '5000');

CREATE TRIGGER ignore_points_upsert_trigger BEFORE INSERT OR UPDATE ON public.fixtures_submissions FOR EACH ROW EXECUTE FUNCTION public.ignore_points_upsert();

CREATE TRIGGER trg_update_fixtures_submissions_updated_at BEFORE UPDATE ON public.fixtures_submissions FOR EACH ROW EXECUTE FUNCTION public.update_fixtures_submissions_updated_at();

drop trigger if exists "on_auth_user_created" on "auth"."users";

CREATE TRIGGER on_auth_user_created AFTER INSERT ON auth.users FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();


