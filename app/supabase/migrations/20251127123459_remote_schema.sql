

SET statement_timeout = 0;
SET lock_timeout = 0;
SET idle_in_transaction_session_timeout = 0;
SET client_encoding = 'UTF8';
SET standard_conforming_strings = on;
SELECT pg_catalog.set_config('search_path', '', false);
SET check_function_bodies = false;
SET xmloption = content;
SET client_min_messages = warning;
SET row_security = off;


CREATE EXTENSION IF NOT EXISTS "pg_cron" WITH SCHEMA "pg_catalog";






CREATE EXTENSION IF NOT EXISTS "pg_net" WITH SCHEMA "extensions";






CREATE EXTENSION IF NOT EXISTS "pgsodium";






CREATE SCHEMA IF NOT EXISTS "private";


ALTER SCHEMA "private" OWNER TO "postgres";


COMMENT ON SCHEMA "public" IS 'standard public schema';



CREATE EXTENSION IF NOT EXISTS "pg_graphql" WITH SCHEMA "graphql";






CREATE EXTENSION IF NOT EXISTS "pg_stat_statements" WITH SCHEMA "extensions";






CREATE EXTENSION IF NOT EXISTS "pgcrypto" WITH SCHEMA "extensions";






CREATE EXTENSION IF NOT EXISTS "pgjwt" WITH SCHEMA "extensions";






CREATE EXTENSION IF NOT EXISTS "supabase_vault" WITH SCHEMA "vault";






CREATE EXTENSION IF NOT EXISTS "uuid-ossp" WITH SCHEMA "extensions";






CREATE TYPE "public"."Club" AS ENUM (
    'ARS',
    'AVL',
    'BOU',
    'BRE',
    'BHA',
    'BUR',
    'CHE',
    'CRY',
    'EVE',
    'FUL',
    'IPS',
    'LEE',
    'LEI',
    'LIV',
    'LUT',
    'MCI',
    'MUN',
    'NEW',
    'NFO',
    'SHU',
    'SOU',
    'STO',
    'SUN',
    'TOT',
    'WAT',
    'WHU',
    'WOL'
);


ALTER TYPE "public"."Club" OWNER TO "postgres";


CREATE TYPE "public"."ContentType" AS ENUM (
    'Audio',
    'Video'
);


ALTER TYPE "public"."ContentType" OWNER TO "postgres";


CREATE TYPE "public"."DisplayType" AS ENUM (
    'Episode',
    'Highlight'
);


ALTER TYPE "public"."DisplayType" OWNER TO "postgres";


CREATE TYPE "public"."Environment" AS ENUM (
    'Development',
    'Staging',
    'Production'
);


ALTER TYPE "public"."Environment" OWNER TO "postgres";


CREATE TYPE "public"."Orientation" AS ENUM (
    'Landscape',
    'Portrait'
);


ALTER TYPE "public"."Orientation" OWNER TO "postgres";


CREATE TYPE "public"."push_token_method" AS ENUM (
    'add',
    'remove'
);


ALTER TYPE "public"."push_token_method" OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."count_total_unique_players"() RETURNS bigint
    LANGUAGE "plpgsql" STABLE
    AS $$
DECLARE
    total_unique_players bigint;
BEGIN
    SELECT COUNT(DISTINCT user_id)
    INTO total_unique_players
    FROM fixtures_submissions;

    RETURN total_unique_players;
END;
$$;


ALTER FUNCTION "public"."count_total_unique_players"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."get_league_current_round"("_league_id" "uuid") RETURNS TABLE("id" "uuid", "name" "text", "created_at" timestamp with time zone, "members" "jsonb")
    LANGUAGE "sql" STABLE SECURITY DEFINER
    SET "search_path" TO 'public', 'private'
    AS $$
with member_stats as (
    select
        m.user_id,
        coalesce(l.total_points, 0) as total_points,
        rank() over (
            order by coalesce(l.total_points, 0) desc
        ) as position
    from private.fixtures_leagues_members m
    left join public.fixtures_current_round_leaderboard l
      on l.user_id = m.user_id
    where m.league_id = _league_id
)
select
    fl.id,
    fl.name,
    fl.created_at,
    coalesce(
        jsonb_agg(
            jsonb_build_object(
                'user_id', ms.user_id,
                'profile', to_jsonb(p),
                'total_points', ms.total_points,
                'position', ms.position
            )
        ) filter (where p.id is not null),
        '[]'::jsonb
    ) as members
from public.fixtures_leagues fl
join member_stats ms
    on true
left join public.profiles p
    on p.id = ms.user_id
where fl.id = _league_id
group by fl.id
$$;


ALTER FUNCTION "public"."get_league_current_round"("_league_id" "uuid") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."get_user_ids_for_before_match_start"() RETURNS TABLE("user_id" "uuid", "expo_push_tokens" "text"[])
    LANGUAGE "sql" STABLE
    AS $$
  SELECT DISTINCT n.user_id, n.expo_push_tokens
  FROM notifications n
  JOIN profiles p ON p.id = n.user_id
  WHERE (p.is_member = TRUE OR p.is_legacy_member = TRUE)
    AND n.fixtures_before_match_start = TRUE
    AND n.expo_push_tokens IS NOT NULL
$$;


ALTER FUNCTION "public"."get_user_ids_for_before_match_start"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."get_user_ids_for_correct_result_by_match"("_match_id" "uuid", "_home_score" integer, "_away_score" integer) RETURNS TABLE("user_id" "uuid", "expo_push_tokens" "text"[])
    LANGUAGE "sql" STABLE
    AS $$
  SELECT n.user_id, n.expo_push_tokens
  FROM notifications n
  JOIN profiles p ON p.id = n.user_id
  JOIN fixtures_submissions fs ON n.user_id = fs.user_id
  WHERE (p.is_member = TRUE OR p.is_legacy_member = TRUE)
    AND fs.match_id = _match_id
    AND fs.home_score = _home_score
    AND fs.away_score = _away_score
    AND n.fixtures_correct_result = TRUE
    AND n.expo_push_tokens IS NOT NULL;
$$;


ALTER FUNCTION "public"."get_user_ids_for_correct_result_by_match"("_match_id" "uuid", "_home_score" integer, "_away_score" integer) OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."get_user_ids_for_deadline_by_round_id"("_round_id" "uuid") RETURNS TABLE("user_id" "uuid", "expo_push_tokens" "text"[])
    LANGUAGE "sql" STABLE
    AS $$
  SELECT DISTINCT n.user_id, n.expo_push_tokens
  FROM notifications n
  JOIN profiles p ON p.id = n.user_id
  WHERE (p.is_member = TRUE OR p.is_legacy_member = TRUE)
    AND n.fixtures_new_round = TRUE
    AND n.expo_push_tokens IS NOT NULL
    AND NOT EXISTS (
      SELECT 1
      FROM fixtures_submissions fs
      JOIN fixtures_matches fm ON fs.match_id = fm.id
      WHERE fm.round_id = _round_id
        AND fs.user_id = n.user_id
    );
$$;


ALTER FUNCTION "public"."get_user_ids_for_deadline_by_round_id"("_round_id" "uuid") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."get_user_ids_for_new_round"() RETURNS TABLE("user_id" "uuid", "expo_push_tokens" "text"[])
    LANGUAGE "sql" STABLE
    AS $$
  SELECT DISTINCT n.user_id, n.expo_push_tokens
  FROM notifications n
  JOIN profiles p ON p.id = n.user_id
  WHERE (p.is_member = TRUE OR p.is_legacy_member = TRUE)
    AND n.fixtures_new_round = TRUE
    AND n.expo_push_tokens IS NOT NULL;
$$;


ALTER FUNCTION "public"."get_user_ids_for_new_round"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."get_user_ids_for_round_summary_by_round_id"("_round_id" "uuid") RETURNS TABLE("user_id" "uuid", "expo_push_tokens" "text"[])
    LANGUAGE "sql" STABLE
    AS $$
  SELECT DISTINCT n.user_id, n.expo_push_tokens
  FROM notifications n
  JOIN profiles p ON p.id = n.user_id
  JOIN fixtures_submissions fs ON n.user_id = fs.user_id
  JOIN fixtures_matches fm ON fs.match_id = fm.id
  WHERE (p.is_member = TRUE OR p.is_legacy_member = TRUE)
    AND fm.round_id = _round_id
    AND n.fixtures_new_round = TRUE
    AND n.expo_push_tokens IS NOT NULL;
$$;


ALTER FUNCTION "public"."get_user_ids_for_round_summary_by_round_id"("_round_id" "uuid") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."get_user_leagues_with_members"() RETURNS TABLE("id" "uuid", "name" "text", "host" "uuid", "password" "text", "created_at" timestamp with time zone, "members" "jsonb")
    LANGUAGE "sql" STABLE SECURITY DEFINER
    SET "search_path" TO 'public', 'private'
    AS $$
  select
    fl.id,
    fl.name,
    fl.host,
    case when fl.host = auth.uid() then fl.password end as password,
    fl.created_at,
    coalesce(
      jsonb_agg(
        jsonb_build_object(
          'user_id', r.user_id,
          'profile', to_jsonb(p),
          'total_points', r.total_points,
          'position', r.rank
        )
      ) filter (where p.id is not null),
      '[]'::jsonb
    ) as members
  from public.fixtures_leagues fl
  join private.fixtures_leagues_members u
    on u.league_id = fl.id
  left join lateral (
    select
      m.user_id,
      coalesce(l.total_points, 0) as total_points,
      rank() over (partition by m.league_id order by coalesce(l.total_points, 0) desc) as rank
    from private.fixtures_leagues_members m
    left join public.fixtures_leaderboard l
      on l.user_id = m.user_id
    where m.league_id = fl.id
  ) r
    on true
  left join public.profiles p
    on p.id = r.user_id
  where u.user_id = auth.uid()
  group by fl.id
$$;


ALTER FUNCTION "public"."get_user_leagues_with_members"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."handle_new_user"() RETURNS "trigger"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO ''
    AS $$
begin
  insert into public.profiles (id, full_name, avatar_url)
  values (new.id, new.raw_user_meta_data->>'full_name', new.raw_user_meta_data->>'avatar_url');
  
  insert into private.emails (address)
  values (new.email);

  insert into public.notifications (user_id)
  values (new.id);
  
  return new;
end;
$$;


ALTER FUNCTION "public"."handle_new_user"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."is_email_registered"("email" "text") RETURNS boolean
    LANGUAGE "plpgsql" SECURITY DEFINER
    AS $$DECLARE
    exists BOOLEAN;
BEGIN
    SELECT EXISTS (SELECT 1 FROM private.emails WHERE LOWER(address) = LOWER(email))
    INTO exists;
    RETURN exists;
END;$$;


ALTER FUNCTION "public"."is_email_registered"("email" "text") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."join_league"("id" "uuid", "password" "text") RETURNS "void"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'public', 'private'
    AS $$
begin
  if exists (
    select 1
    from public.fixtures_leagues l
    where l.id = join_league.id
      and l.password = join_league.password
  ) then
    insert into private.fixtures_leagues_members (league_id, user_id)
    values (join_league.id, auth.uid())
    on conflict do nothing;
  else
    raise exception 'Invalid league id or password';
  end if;
end;
$$;


ALTER FUNCTION "public"."join_league"("id" "uuid", "password" "text") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."leave_league"("_league_id" "uuid") RETURNS "void"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'public', 'private'
    AS $$
declare
    current_host uuid;  
    new_host uuid;
    remaining_members int;
begin
    if not exists (
        select 1
        from private.fixtures_leagues_members
        where league_id = _league_id
          and user_id = auth.uid()
    ) then
        raise exception 'You are not a member of this league';
    end if;

    select host into current_host
    from public.fixtures_leagues
    where id = _league_id;

    delete from private.fixtures_leagues_members
    where league_id = _league_id
      and user_id = auth.uid();

    select count(*) into remaining_members
    from private.fixtures_leagues_members
    where league_id = _league_id;

    if remaining_members = 0 then
        delete from public.fixtures_leagues
        where id = _league_id;
    elsif current_host = auth.uid() then
        select user_id into new_host
        from private.fixtures_leagues_members
        where league_id = _league_id
        order by random()
        limit 1;

        update public.fixtures_leagues
        set host = new_host
        where id = league_id;
    end if;
end;
$$;


ALTER FUNCTION "public"."leave_league"("_league_id" "uuid") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."recalculate_follow_counts"() RETURNS "void"
    LANGUAGE "plpgsql"
    AS $$
BEGIN
  -- Reset all counts to zero first (important if data was deleted)
  UPDATE profiles
  SET followers = 0,
      following = 0;

  -- Recalculate follower_count (how many people follow this profile)
  UPDATE profiles p
  SET followers = sub.count
  FROM (
    SELECT following_id AS profile_id, COUNT(*) AS count
    FROM follows
    GROUP BY following_id
  ) AS sub
  WHERE p.id = sub.profile_id;

  -- Recalculate following_count (how many profiles this user follows)
  UPDATE profiles p
  SET following = sub.count
  FROM (
    SELECT follower_id AS profile_id, COUNT(*) AS count
    FROM follows
    GROUP BY follower_id
  ) AS sub
  WHERE p.id = sub.profile_id;
END;
$$;


ALTER FUNCTION "public"."recalculate_follow_counts"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."trigger_join_league_for_host"() RETURNS "trigger"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'public'
    AS $$
begin
  perform public.join_league(new.id, new.password);
  return new;
end;
$$;


ALTER FUNCTION "public"."trigger_join_league_for_host"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."update_expo_push_token"("_user_id" "uuid", "_token" "text", "_method" "public"."push_token_method") RETURNS "text"[]
    LANGUAGE "plpgsql"
    AS $$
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
$$;


ALTER FUNCTION "public"."update_expo_push_token"("_user_id" "uuid", "_token" "text", "_method" "public"."push_token_method") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."update_fixtures_stats_latest_round"() RETURNS "void"
    LANGUAGE "plpgsql"
    AS $$
BEGIN
    WITH latest_round AS (
        SELECT id AS round_id, season_id, number AS round_number
        FROM fixtures_rounds
        ORDER BY number DESC
        LIMIT 1
    ),
    current_round AS (
        SELECT 
            fs.user_id,
            lr.season_id,
            lr.round_id,
            lr.round_number,
            SUM(fs.points) AS points,
            RANK() OVER (ORDER BY SUM(fs.points) DESC) AS rank
        FROM fixtures_submissions fs
        JOIN fixtures_matches fm ON fs.match_id = fm.id
        JOIN latest_round lr ON fm.round_id = lr.round_id
        WHERE fm.state IN (2, 3, 4, 5, 6, 7, 8, 9, 21, 22, 25)
        GROUP BY fs.user_id, lr.season_id, lr.round_id, lr.round_number
    ),
    total_points_per_user AS (
        SELECT 
            fs.user_id,
            lr.season_id,
            SUM(fs.points) AS total_points
        FROM fixtures_submissions fs
        JOIN fixtures_matches fm ON fs.match_id = fm.id
        JOIN fixtures_rounds lr ON fm.round_id = lr.id
        GROUP BY fs.user_id, lr.season_id
    ),
    overall_ranks AS (
        SELECT
            user_id,
            season_id,
            total_points,
            RANK() OVER (ORDER BY total_points DESC) AS overall_rank
        FROM total_points_per_user
    )
    INSERT INTO fixtures_stats (
        season_id,
        user_id,
        round_number,
        total_points,
        overall_rank,
        points,
        rank
    )
    SELECT
        cr.season_id,
        cr.user_id,
        cr.round_number,
        o.total_points,
        o.overall_rank,
        cr.points,
        cr.rank
    FROM current_round cr
    JOIN overall_ranks o 
        ON o.user_id = cr.user_id
       AND o.season_id = cr.season_id
    ON CONFLICT (season_id, round_number, user_id)
    DO UPDATE SET
        total_points = EXCLUDED.total_points,
        overall_rank = EXCLUDED.overall_rank,
        points = EXCLUDED.points,
        rank = EXCLUDED.rank;
END;
$$;


ALTER FUNCTION "public"."update_fixtures_stats_latest_round"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."update_fixtures_submissions_updated_at"() RETURNS "trigger"
    LANGUAGE "plpgsql"
    AS $$
begin
  if (new.home_score is distinct from old.home_score OR
      new.away_score is distinct from old.away_score OR
      new.updated_at is distinct from old.updated_at) then
    new.updated_at := now();
  end if;
  return new;
end;
$$;


ALTER FUNCTION "public"."update_fixtures_submissions_updated_at"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."update_follow_counts"() RETURNS "trigger"
    LANGUAGE "plpgsql"
    AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    UPDATE profiles SET following = following + 1 WHERE id = NEW.follower_id;
    UPDATE profiles SET followers = followers + 1 WHERE id = NEW.following_id;
  ELSIF TG_OP = 'DELETE' THEN
    UPDATE profiles SET following = following - 1 WHERE id = OLD.follower_id;
    UPDATE profiles SET followers = followers - 1 WHERE id = OLD.following_id;
  END IF;
  RETURN NULL;
END;
$$;


ALTER FUNCTION "public"."update_follow_counts"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."update_submission_points"() RETURNS "trigger"
    LANGUAGE "plpgsql"
    AS $$
BEGIN
  IF NEW.state NOT IN (2, 3, 5, 22) THEN
    UPDATE fixtures_submissions AS s
    SET points = 0
    WHERE s.match_id = NEW.id;
    RETURN NEW;
  END IF;

  IF (NEW.home_score IS DISTINCT FROM OLD.home_score)
     OR (NEW.away_score IS DISTINCT FROM OLD.away_score)
     OR (NEW.state = 2 AND OLD.state = 1) THEN

    UPDATE fixtures_submissions AS s
    SET points = (
      CASE
        WHEN s.home_score = NEW.home_score AND s.away_score = NEW.away_score THEN 9
        WHEN (s.home_score - s.away_score) = (NEW.home_score - NEW.away_score) THEN 4
        WHEN ((s.home_score > s.away_score AND NEW.home_score > NEW.away_score)
              OR (s.home_score < s.away_score AND NEW.home_score < NEW.away_score)
              OR (s.home_score = s.away_score AND NEW.home_score = NEW.away_score)) THEN 3
        ELSE 0
      END
    ) * CASE WHEN NEW.motw THEN 2 ELSE 1 END
    WHERE s.match_id = NEW.id;

  END IF;

  RETURN NEW;
END;
$$;


ALTER FUNCTION "public"."update_submission_points"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."upload_avatar"("image" "bytea", "mime_type" "text", "extension" "text") RETURNS "text"
    LANGUAGE "plpgsql"
    AS $$
DECLARE
    user_id UUID;
    object_url TEXT;
    allowed_extensions TEXT[] := ARRAY['jpg', 'jpeg', 'png', 'gif', 'webp'];
BEGIN
    -- Get user ID from the authentication token
    SELECT auth.uid() INTO user_id;

    -- Validate the file extension
    IF extension NOT IN (SELECT unnest(allowed_extensions)) THEN
        RAISE EXCEPTION 'Invalid file extension. Allowed: jpg, jpeg, png, gif, webp';
    END IF;

    -- Upload the image
    object_url :=
        (SELECT storage.upload('avatars', user_id::TEXT || '.' || extension, image, mime_type));

    -- Return the URL of the uploaded image
    RETURN object_url;
END;
$$;


ALTER FUNCTION "public"."upload_avatar"("image" "bytea", "mime_type" "text", "extension" "text") OWNER TO "postgres";

SET default_tablespace = '';

SET default_table_access_method = "heap";


CREATE TABLE IF NOT EXISTS "private"."emails" (
    "address" "text" NOT NULL
);


ALTER TABLE "private"."emails" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "private"."fixtures_leagues_members" (
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "league_id" "uuid" NOT NULL,
    "user_id" "uuid" NOT NULL
);


ALTER TABLE "private"."fixtures_leagues_members" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "private"."fixtures_submissions_audit_log" (
    "id" bigint NOT NULL,
    "created_at" timestamp with time zone DEFAULT "now"(),
    "user_id" "uuid",
    "payload" "jsonb"
);


ALTER TABLE "private"."fixtures_submissions_audit_log" OWNER TO "postgres";


ALTER TABLE "private"."fixtures_submissions_audit_log" ALTER COLUMN "id" ADD GENERATED ALWAYS AS IDENTITY (
    SEQUENCE NAME "private"."fixtures_submissions_audit_log_id_seq"
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1
);



CREATE TABLE IF NOT EXISTS "public"."fixtures_matches" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "round_id" "uuid" NOT NULL,
    "home_score" smallint DEFAULT '0'::smallint NOT NULL,
    "away_score" smallint DEFAULT '0'::smallint NOT NULL,
    "motw" boolean DEFAULT false NOT NULL,
    "starts_at" timestamp with time zone NOT NULL,
    "sportmonks_id" integer NOT NULL,
    "home" "text" DEFAULT 'LIV'::"text" NOT NULL,
    "away" "text" DEFAULT 'EVE'::"text" NOT NULL,
    "state" smallint DEFAULT '1'::smallint NOT NULL,
    CONSTRAINT "fixtures_matches_away_check" CHECK (("length"("away") = 3)),
    CONSTRAINT "fixtures_matches_home_check" CHECK (("length"("home") = 3)),
    CONSTRAINT "fixtures_matches_state_check" CHECK ((("state" > 0) AND ("state" < 29)))
);


ALTER TABLE "public"."fixtures_matches" OWNER TO "postgres";


COMMENT ON COLUMN "public"."fixtures_matches"."state" IS 'NOT_STARTED = 1,   FIRST_HALF = 2,   HALF_TIME = 3,   SECOND_HALF = 22,   FULL_TIME = 5,   BREAK = 4,   INPLAY_EXTRA_TIME = 6,   EXTRA_TIME_BREAK = 21,   FINISHED_AFTER_EXTRA_TIME = 7,   PENALTY_BREAK = 25,   PENALTY_SHOOTOUT = 9,   FULL_TIME_AFTER_PENALTY_SHOOTOUT = 8,   SUSPENDED = 11,   DELAYED = 16,   TBA = 13,   CANCELLED = 12,   POSTPONED = 10,   WALKOVER = 14';



CREATE TABLE IF NOT EXISTS "public"."fixtures_rounds" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "season_id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "starts_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "ends_at" timestamp with time zone NOT NULL,
    "number" smallint DEFAULT '0'::smallint NOT NULL,
    "published" boolean DEFAULT false NOT NULL
);


ALTER TABLE "public"."fixtures_rounds" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."fixtures_submissions" (
    "user_id" "uuid" DEFAULT "auth"."uid"() NOT NULL,
    "match_id" "uuid" NOT NULL,
    "home_score" smallint DEFAULT '0'::smallint NOT NULL,
    "away_score" smallint DEFAULT '0'::smallint NOT NULL,
    "points" smallint DEFAULT '0'::smallint NOT NULL,
    "updated_at" timestamp with time zone DEFAULT "now"() NOT NULL
);


ALTER TABLE "public"."fixtures_submissions" OWNER TO "postgres";


CREATE OR REPLACE VIEW "public"."admin_stats_fixtures_rounds" AS
 SELECT "fr"."id" AS "round_id",
    "fr"."season_id",
    "fr"."number" AS "round_number",
    COALESCE("fs"."unique_submissions", (0)::bigint) AS "submissions"
   FROM ("public"."fixtures_rounds" "fr"
     LEFT JOIN ( SELECT "fm"."round_id",
            "count"(DISTINCT "fs_1"."user_id") AS "unique_submissions"
           FROM ("public"."fixtures_submissions" "fs_1"
             JOIN "public"."fixtures_matches" "fm" ON (("fs_1"."match_id" = "fm"."id")))
          GROUP BY "fm"."round_id") "fs" ON (("fr"."id" = "fs"."round_id")));


ALTER TABLE "public"."admin_stats_fixtures_rounds" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."profiles" (
    "id" "uuid" NOT NULL,
    "updated_at" timestamp with time zone,
    "username" "text",
    "full_name" "text",
    "avatar_url" "text",
    "fan_since" smallint,
    "birth_year" smallint,
    "email" "text",
    "fan_of" "public"."Club",
    "followers" smallint DEFAULT '0'::smallint NOT NULL,
    "following" smallint DEFAULT '0'::smallint NOT NULL,
    "is_member" boolean DEFAULT false NOT NULL,
    "is_legacy_member" boolean DEFAULT false NOT NULL,
    "legacy_uid" "text",
    "created_at" timestamp with time zone,
    "migrated" boolean DEFAULT false NOT NULL,
    CONSTRAINT "profiles_birth_year_check" CHECK ((("birth_year" > 1920) OR ("birth_year" IS NULL))),
    CONSTRAINT "profiles_fan_since_check" CHECK ((("fan_since" > 1950) OR ("fan_since" IS NULL))),
    CONSTRAINT "profiles_is_member_check" CHECK (("is_member" = ANY (ARRAY[true, false]))),
    CONSTRAINT "username_length" CHECK (("char_length"("username") >= 3))
);


ALTER TABLE "public"."profiles" OWNER TO "postgres";


CREATE OR REPLACE VIEW "public"."admin_stats_profiles_fan_of" AS
 SELECT "profiles"."fan_of" AS "club",
    "count"(*) AS "total_profiles"
   FROM "public"."profiles"
  WHERE ("profiles"."fan_of" IS NOT NULL)
  GROUP BY "profiles"."fan_of"
  ORDER BY "profiles"."fan_of";


ALTER TABLE "public"."admin_stats_profiles_fan_of" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."collections" (
    "id" "text" NOT NULL,
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "name" "text",
    "description" "text",
    "image" "text",
    "featured" boolean DEFAULT false NOT NULL,
    "message" "text",
    "blurhash" "text" DEFAULT ''::"text"
);


ALTER TABLE "public"."collections" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."config" (
    "environment" "public"."Environment" NOT NULL,
    "shouldDisplayFixtures" boolean DEFAULT false NOT NULL,
    "minimumRequiredVersion" "text",
    "isInAppPurchasesEnabled" boolean DEFAULT true NOT NULL,
    "shouldDisplayFixturesStatOverview" boolean DEFAULT false NOT NULL,
    "minimumRecommendedVersion" "text",
    "shouldDisplayHighlights" boolean DEFAULT true NOT NULL,
    "isNotificationsEnabled" boolean DEFAULT true NOT NULL,
    CONSTRAINT "config_isInAppPurchasesEnabled_check" CHECK (("isInAppPurchasesEnabled" = ANY (ARRAY[true, false]))),
    CONSTRAINT "config_minimumRecommendedVersion_check" CHECK (("length"("minimumRecommendedVersion") > 0)),
    CONSTRAINT "config_minimumRequiredVersion_check" CHECK (("length"("minimumRequiredVersion") > 0)),
    CONSTRAINT "config_shouldDisplayHighlights_check" CHECK (("shouldDisplayHighlights" = ANY (ARRAY[true, false])))
);


ALTER TABLE "public"."config" OWNER TO "postgres";


COMMENT ON TABLE "public"."config" IS 'Feature flags for environments';



CREATE TABLE IF NOT EXISTS "public"."content" (
    "id" bigint NOT NULL,
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "type" "public"."DisplayType" NOT NULL,
    "playback_id" "text" NOT NULL,
    "title" "text" NOT NULL,
    "description" "text",
    "image" "text",
    "collection" "text",
    "episode" numeric,
    "duration" smallint NOT NULL,
    "featured" boolean DEFAULT false NOT NULL,
    "hidden" boolean DEFAULT false NOT NULL,
    "published" boolean DEFAULT true NOT NULL,
    "season" numeric,
    "content_type" "public"."ContentType" DEFAULT 'Video'::"public"."ContentType" NOT NULL,
    "orientation" "public"."Orientation" DEFAULT 'Portrait'::"public"."Orientation" NOT NULL,
    "premium" boolean DEFAULT false NOT NULL,
    "blurhash" "text",
    "video_playback_id" "text",
    "tag" "text",
    CONSTRAINT "content_duration_check" CHECK (("duration" > 0)),
    CONSTRAINT "content_featured_check" CHECK (("featured" = ANY (ARRAY[true, false]))),
    CONSTRAINT "content_hidden_check" CHECK (("hidden" = ANY (ARRAY[true, false]))),
    CONSTRAINT "content_playback_id_check" CHECK (("length"("playback_id") <= 255)),
    CONSTRAINT "content_premium_check" CHECK (("premium" = ANY (ARRAY[true, false]))),
    CONSTRAINT "content_published_check" CHECK (("published" = ANY (ARRAY[true, false])))
);


ALTER TABLE "public"."content" OWNER TO "postgres";


ALTER TABLE "public"."content" ALTER COLUMN "id" ADD GENERATED BY DEFAULT AS IDENTITY (
    SEQUENCE NAME "public"."content_id_seq"
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1
);



CREATE TABLE IF NOT EXISTS "public"."feedback" (
    "id" bigint NOT NULL,
    "user_id" "uuid",
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "message" "text" NOT NULL,
    "allow_contact" boolean DEFAULT false NOT NULL,
    "did_contact" boolean DEFAULT false NOT NULL
);


ALTER TABLE "public"."feedback" OWNER TO "postgres";


ALTER TABLE "public"."feedback" ALTER COLUMN "id" ADD GENERATED BY DEFAULT AS IDENTITY (
    SEQUENCE NAME "public"."feedback_id_seq"
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1
);



CREATE MATERIALIZED VIEW "public"."fixtures_current_round_leaderboard" AS
 SELECT "fs"."user_id",
    "sum"("fs"."points") AS "total_points",
    "rank"() OVER (ORDER BY ("sum"("fs"."points")) DESC) AS "position"
   FROM ("public"."fixtures_submissions" "fs"
     JOIN "public"."fixtures_matches" "fm" ON (("fs"."match_id" = "fm"."id")))
  WHERE (("fm"."round_id" = ( SELECT "fr"."id"
           FROM "public"."fixtures_rounds" "fr"
          WHERE ("fr"."starts_at" < "now"())
          ORDER BY "fr"."number" DESC
         LIMIT 1)) AND ("fm"."state" > 1))
  GROUP BY "fs"."user_id"
  WITH NO DATA;


ALTER TABLE "public"."fixtures_current_round_leaderboard" OWNER TO "postgres";


CREATE MATERIALIZED VIEW "public"."fixtures_leaderboard" AS
 SELECT "fixtures_submissions"."user_id",
    "sum"("fixtures_submissions"."points") AS "total_points",
    "rank"() OVER (ORDER BY ("sum"("fixtures_submissions"."points")) DESC) AS "position"
   FROM "public"."fixtures_submissions"
  GROUP BY "fixtures_submissions"."user_id"
  WITH NO DATA;


ALTER TABLE "public"."fixtures_leaderboard" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."fixtures_leagues" (
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "name" "text" NOT NULL,
    "password" "text" NOT NULL,
    "host" "uuid" DEFAULT "auth"."uid"(),
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL
);


ALTER TABLE "public"."fixtures_leagues" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."fixtures_seasons" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "tournament_id" "uuid" NOT NULL,
    "sportmonks_id" integer NOT NULL,
    "next_round_starts_at" timestamp with time zone NOT NULL,
    "ends_at" timestamp with time zone NOT NULL
);


ALTER TABLE "public"."fixtures_seasons" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."fixtures_stats" (
    "total_points" bigint NOT NULL,
    "overall_rank" bigint NOT NULL,
    "user_id" "uuid" NOT NULL,
    "points" smallint DEFAULT '0'::smallint NOT NULL,
    "rank" smallint DEFAULT '0'::smallint,
    "round_number" smallint DEFAULT '0'::smallint NOT NULL,
    "season_id" "uuid"
);


ALTER TABLE "public"."fixtures_stats" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."fixtures_tournaments" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "name" "text" NOT NULL,
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "round_interval" smallint,
    "min_matches_per_round" smallint DEFAULT '0'::smallint NOT NULL,
    "sportmonks_id" integer NOT NULL,
    "max_matches_per_round" smallint DEFAULT '0'::smallint NOT NULL,
    "active" boolean DEFAULT false NOT NULL,
    CONSTRAINT "fixtures_tournaments_active_check" CHECK (("active" = ANY (ARRAY[true, false])))
);


ALTER TABLE "public"."fixtures_tournaments" OWNER TO "postgres";


COMMENT ON COLUMN "public"."fixtures_tournaments"."max_matches_per_round" IS 'Maximum number of matches in a round, for a round to be considered normal and pass automatically';



CREATE TABLE IF NOT EXISTS "public"."follows" (
    "follower_id" "uuid" DEFAULT "auth"."uid"() NOT NULL,
    "following_id" "uuid" NOT NULL,
    "created_at" timestamp with time zone DEFAULT "now"(),
    CONSTRAINT "follows_check" CHECK (("follower_id" <> "following_id"))
);


ALTER TABLE "public"."follows" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."legacy_subscriptions" (
    "user_id" "uuid" DEFAULT "auth"."uid"() NOT NULL,
    "payment_id" "text" NOT NULL,
    "payment_method" "text" NOT NULL,
    "customer_id" "text" NOT NULL,
    "subscription_id" "text" NOT NULL
);


ALTER TABLE "public"."legacy_subscriptions" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."notifications" (
    "user_id" "uuid" DEFAULT "auth"."uid"() NOT NULL,
    "new_episode" boolean DEFAULT true NOT NULL,
    "fixtures_deadline" boolean DEFAULT true NOT NULL,
    "promotional" boolean DEFAULT true NOT NULL,
    "fixtures_before_match_start" boolean DEFAULT false NOT NULL,
    "fixtures_new_round" boolean DEFAULT true NOT NULL,
    "fixtures_round_summary" boolean DEFAULT true NOT NULL,
    "fixtures_correct_result" boolean DEFAULT true NOT NULL,
    "expo_push_tokens" "text"[],
    CONSTRAINT "notifications_expo_push_tokens_check" CHECK (("cardinality"("expo_push_tokens") <= 5))
);


ALTER TABLE "public"."notifications" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."promotions" (
    "id" bigint NOT NULL,
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "title" "text" NOT NULL,
    "description" "text" NOT NULL,
    "image" "text" NOT NULL,
    "href" "text" NOT NULL,
    "show_to_non_members" boolean DEFAULT true NOT NULL,
    "show_to_members" boolean DEFAULT false NOT NULL
);


ALTER TABLE "public"."promotions" OWNER TO "postgres";


ALTER TABLE "public"."promotions" ALTER COLUMN "id" ADD GENERATED BY DEFAULT AS IDENTITY (
    SEQUENCE NAME "public"."promotions_id_seq"
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1
);



CREATE TABLE IF NOT EXISTS "public"."subscriptions" (
    "user_id" "uuid" NOT NULL,
    "revenuecat_user_id" "text" NOT NULL,
    "original_app_user_id" "text",
    "first_seen" timestamp with time zone,
    "management_url" "text",
    "status" "text" DEFAULT 'active'::"text" NOT NULL,
    "current_product_id" "text",
    "current_store" "text",
    "current_period_start" timestamp with time zone,
    "current_period_end" timestamp with time zone,
    "grace_period_expires_date" timestamp with time zone,
    "billing_issues_detected_at" timestamp with time zone,
    "auto_resume_date" timestamp with time zone,
    "cancel_at_period_end" boolean DEFAULT false,
    "is_sandbox" boolean DEFAULT false,
    "ownership_type" "text",
    "created_at" timestamp with time zone DEFAULT "now"(),
    "updated_at" timestamp with time zone DEFAULT "now"(),
    CONSTRAINT "subscriptions_current_store_check" CHECK (("current_store" = ANY (ARRAY['app_store'::"text", 'play_store'::"text", 'promotional'::"text", 'amazon'::"text", 'stripe'::"text"]))),
    CONSTRAINT "subscriptions_ownership_type_check" CHECK (("ownership_type" = ANY (ARRAY['PURCHASED'::"text", 'FAMILY_SHARED'::"text", 'GIFTED'::"text"]))),
    CONSTRAINT "subscriptions_status_check" CHECK (("status" = ANY (ARRAY['active'::"text", 'canceled'::"text", 'expired'::"text", 'grace_period'::"text", 'billing_issue'::"text"])))
);


ALTER TABLE "public"."subscriptions" OWNER TO "postgres";


ALTER TABLE ONLY "private"."fixtures_leagues_members"
    ADD CONSTRAINT "fixtures_leagues_members_pkey" PRIMARY KEY ("user_id", "league_id");



ALTER TABLE ONLY "private"."fixtures_submissions_audit_log"
    ADD CONSTRAINT "fixtures_submissions_audit_log_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."collections"
    ADD CONSTRAINT "collections_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."config"
    ADD CONSTRAINT "config_pkey" PRIMARY KEY ("environment");



ALTER TABLE ONLY "public"."content"
    ADD CONSTRAINT "content_id_key" UNIQUE ("id");



ALTER TABLE ONLY "public"."content"
    ADD CONSTRAINT "content_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."feedback"
    ADD CONSTRAINT "feedback_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."fixtures_leagues"
    ADD CONSTRAINT "fixtures_leagues_name_key" UNIQUE ("name");



ALTER TABLE ONLY "public"."fixtures_leagues"
    ADD CONSTRAINT "fixtures_leagues_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."fixtures_matches"
    ADD CONSTRAINT "fixtures_matches_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."fixtures_matches"
    ADD CONSTRAINT "fixtures_matches_sportsmonks_id_key" UNIQUE ("sportmonks_id");



ALTER TABLE ONLY "public"."fixtures_rounds"
    ADD CONSTRAINT "fixtures_rounds_numbers_pkey" UNIQUE ("season_id", "number");



ALTER TABLE ONLY "public"."fixtures_rounds"
    ADD CONSTRAINT "fixtures_rounds_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."fixtures_seasons"
    ADD CONSTRAINT "fixtures_seasons_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."fixtures_submissions"
    ADD CONSTRAINT "fixtures_submissions_pkey" PRIMARY KEY ("user_id", "match_id");



ALTER TABLE ONLY "public"."fixtures_tournaments"
    ADD CONSTRAINT "fixtures_tournaments_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."fixtures_tournaments"
    ADD CONSTRAINT "fixtures_tournaments_sportsmonks_season_id_key" UNIQUE ("sportmonks_id");



ALTER TABLE ONLY "public"."follows"
    ADD CONSTRAINT "follows_pkey" PRIMARY KEY ("follower_id", "following_id");



ALTER TABLE ONLY "public"."notifications"
    ADD CONSTRAINT "notifications_pkey" PRIMARY KEY ("user_id");



ALTER TABLE ONLY "public"."profiles"
    ADD CONSTRAINT "profiles_email_key" UNIQUE ("email");



ALTER TABLE ONLY "public"."profiles"
    ADD CONSTRAINT "profiles_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."profiles"
    ADD CONSTRAINT "profiles_username_key" UNIQUE ("username");



ALTER TABLE ONLY "public"."promotions"
    ADD CONSTRAINT "promotions_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."legacy_subscriptions"
    ADD CONSTRAINT "subscriptions_legacy_pkey" PRIMARY KEY ("user_id");



ALTER TABLE ONLY "public"."subscriptions"
    ADD CONSTRAINT "subscriptions_pkey" PRIMARY KEY ("user_id");



ALTER TABLE ONLY "public"."subscriptions"
    ADD CONSTRAINT "subscriptions_revenuecat_user_id_key" UNIQUE ("revenuecat_user_id");



ALTER TABLE ONLY "public"."fixtures_rounds"
    ADD CONSTRAINT "unique_season_round_number" UNIQUE ("season_id", "number");



ALTER TABLE ONLY "public"."fixtures_stats"
    ADD CONSTRAINT "unique_season_round_user" UNIQUE ("season_id", "round_number", "user_id");



CREATE INDEX "fixtures_submissions_match_idx" ON "public"."fixtures_submissions" USING "btree" ("match_id");



CREATE INDEX "idx_fixtures_stats_season_round_rank" ON "public"."fixtures_stats" USING "btree" ("season_id", "round_number", "rank");



CREATE INDEX "idx_follows_follower_id" ON "public"."follows" USING "btree" ("follower_id");



CREATE INDEX "idx_follows_following_id" ON "public"."follows" USING "btree" ("following_id");



CREATE INDEX "idx_leaderboard_position" ON "public"."fixtures_leaderboard" USING "btree" ("position");



CREATE OR REPLACE TRIGGER "trg_follow_counts" AFTER INSERT OR DELETE ON "public"."follows" FOR EACH ROW EXECUTE FUNCTION "public"."update_follow_counts"();



CREATE OR REPLACE TRIGGER "trg_join_league_for_host" AFTER INSERT ON "public"."fixtures_leagues" FOR EACH ROW EXECUTE FUNCTION "public"."trigger_join_league_for_host"();



CREATE OR REPLACE TRIGGER "trg_update_fixtures_submissions_updated_at" BEFORE UPDATE ON "public"."fixtures_submissions" FOR EACH ROW EXECUTE FUNCTION "public"."update_fixtures_submissions_updated_at"();



CREATE OR REPLACE TRIGGER "trg_update_submission_points" AFTER UPDATE ON "public"."fixtures_matches" FOR EACH ROW EXECUTE FUNCTION "public"."update_submission_points"();



-- CREATE OR REPLACE TRIGGER "trigger_fixtures_correct_result_notification" AFTER UPDATE ON "public"."fixtures_matches" FOR EACH ROW EXECUTE FUNCTION "supabase_functions"."http_request"('https://cbcjdibvxujfpdkqnpsz.supabase.co/functions/v1/notify-fixtures-correct-result', 'POST', '{"Content-type":"application/json","Authorization":"Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImNiY2pkaWJ2eHVqZnBka3FucHN6Iiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc0MTk0NjMxOCwiZXhwIjoyMDU3NTIyMzE4fQ.J53jpbAFhI5t22aegG3SfUnP3SSuIh30FAIr_vrd9xg"}', '{}', '5000');



-- CREATE OR REPLACE TRIGGER "trigger_fixtures_new_round_notification" AFTER UPDATE ON "public"."fixtures_rounds" FOR EACH ROW EXECUTE FUNCTION "supabase_functions"."http_request"('https://cbcjdibvxujfpdkqnpsz.supabase.co/functions/v1/notify-fixtures-new-round', 'POST', '{"Content-type":"application/json","Authorization":"Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImNiY2pkaWJ2eHVqZnBka3FucHN6Iiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc0MTk0NjMxOCwiZXhwIjoyMDU3NTIyMzE4fQ.J53jpbAFhI5t22aegG3SfUnP3SSuIh30FAIr_vrd9xg","X-Cron-Secret":"cron_ad74bf81adcf1b19abdbff09ac8061ed1c2a053e1135b5ef0dcb22e338a7f794"}', '{}', '5000');



ALTER TABLE ONLY "private"."fixtures_leagues_members"
    ADD CONSTRAINT "fixtures_leagues_members_league_id_fkey" FOREIGN KEY ("league_id") REFERENCES "public"."fixtures_leagues"("id") ON UPDATE CASCADE ON DELETE CASCADE;



ALTER TABLE ONLY "private"."fixtures_leagues_members"
    ADD CONSTRAINT "fixtures_leagues_members_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "auth"."users"("id") ON UPDATE CASCADE ON DELETE CASCADE;



ALTER TABLE ONLY "public"."content"
    ADD CONSTRAINT "content_collection_fkey" FOREIGN KEY ("collection") REFERENCES "public"."collections"("id") ON UPDATE CASCADE ON DELETE SET DEFAULT;



ALTER TABLE ONLY "public"."feedback"
    ADD CONSTRAINT "feedback_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "auth"."users"("id") ON UPDATE CASCADE ON DELETE CASCADE;



ALTER TABLE ONLY "public"."fixtures_leagues"
    ADD CONSTRAINT "fixtures_leagues_host_fkey" FOREIGN KEY ("host") REFERENCES "auth"."users"("id") ON UPDATE CASCADE ON DELETE CASCADE;



ALTER TABLE ONLY "public"."fixtures_matches"
    ADD CONSTRAINT "fixtures_matches_round_id_fkey" FOREIGN KEY ("round_id") REFERENCES "public"."fixtures_rounds"("id") ON UPDATE CASCADE ON DELETE CASCADE;



ALTER TABLE ONLY "public"."fixtures_rounds"
    ADD CONSTRAINT "fixtures_rounds_season_id_fkey" FOREIGN KEY ("season_id") REFERENCES "public"."fixtures_seasons"("id") ON UPDATE CASCADE ON DELETE CASCADE;



ALTER TABLE ONLY "public"."fixtures_seasons"
    ADD CONSTRAINT "fixtures_seasons_tournament_id_fkey" FOREIGN KEY ("tournament_id") REFERENCES "public"."fixtures_tournaments"("id") ON UPDATE CASCADE ON DELETE CASCADE;



ALTER TABLE ONLY "public"."fixtures_stats"
    ADD CONSTRAINT "fixtures_stats_season_id_fkey" FOREIGN KEY ("season_id") REFERENCES "public"."fixtures_seasons"("id") ON UPDATE CASCADE ON DELETE CASCADE;



ALTER TABLE ONLY "public"."fixtures_stats"
    ADD CONSTRAINT "fixtures_stats_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "public"."profiles"("id") ON UPDATE CASCADE ON DELETE CASCADE;



ALTER TABLE ONLY "public"."fixtures_submissions"
    ADD CONSTRAINT "fixtures_submissions_match_id_fkey" FOREIGN KEY ("match_id") REFERENCES "public"."fixtures_matches"("id") ON UPDATE CASCADE ON DELETE RESTRICT;



ALTER TABLE ONLY "public"."fixtures_submissions"
    ADD CONSTRAINT "fixtures_submissions_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "public"."profiles"("id") ON UPDATE CASCADE ON DELETE CASCADE;



ALTER TABLE ONLY "public"."follows"
    ADD CONSTRAINT "follows_follower_id_fkey" FOREIGN KEY ("follower_id") REFERENCES "public"."profiles"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."follows"
    ADD CONSTRAINT "follows_following_id_fkey" FOREIGN KEY ("following_id") REFERENCES "public"."profiles"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."notifications"
    ADD CONSTRAINT "notifications_user_id_fkey1" FOREIGN KEY ("user_id") REFERENCES "public"."profiles"("id") ON UPDATE CASCADE ON DELETE CASCADE;



ALTER TABLE ONLY "public"."profiles"
    ADD CONSTRAINT "profiles_id_fkey" FOREIGN KEY ("id") REFERENCES "auth"."users"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."legacy_subscriptions"
    ADD CONSTRAINT "subscriptions_legacy_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "auth"."users"("id") ON UPDATE CASCADE ON DELETE CASCADE;



ALTER TABLE ONLY "public"."subscriptions"
    ADD CONSTRAINT "subscriptions_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "auth"."users"("id") ON DELETE CASCADE;



ALTER TABLE "private"."emails" ENABLE ROW LEVEL SECURITY;


CREATE POLICY "Enable delete for users based on user_id" ON "public"."follows" FOR DELETE USING ((( SELECT "auth"."uid"() AS "uid") = "follower_id"));



CREATE POLICY "Enable insert for users based on user_id" ON "public"."follows" FOR INSERT WITH CHECK ((( SELECT "auth"."uid"() AS "uid") = "follower_id"));



CREATE POLICY "Enable insert for users based on user_id" ON "public"."notifications" FOR INSERT WITH CHECK ((( SELECT "auth"."uid"() AS "uid") = "user_id"));



CREATE POLICY "Enable read access for all users" ON "public"."collections" FOR SELECT USING (true);



CREATE POLICY "Enable read access for all users" ON "public"."config" FOR SELECT USING (true);



CREATE POLICY "Enable read access for all users" ON "public"."content" FOR SELECT USING (true);



CREATE POLICY "Enable read access for all users" ON "public"."fixtures_leagues" FOR SELECT USING (true);



CREATE POLICY "Enable read access for all users" ON "public"."fixtures_matches" FOR SELECT USING (true);



CREATE POLICY "Enable read access for all users" ON "public"."fixtures_rounds" FOR SELECT USING (true);



CREATE POLICY "Enable read access for all users" ON "public"."fixtures_seasons" FOR SELECT USING (true);



CREATE POLICY "Enable read access for all users" ON "public"."fixtures_stats" FOR SELECT USING (true);



CREATE POLICY "Enable read access for all users" ON "public"."fixtures_tournaments" FOR SELECT USING (true);



CREATE POLICY "Enable read access for all users" ON "public"."follows" FOR SELECT TO "authenticated" USING (true);



CREATE POLICY "Enable read access for all users" ON "public"."promotions" FOR SELECT USING (true);



CREATE POLICY "Enable update access for users based on user_id" ON "public"."notifications" FOR UPDATE USING ((( SELECT "auth"."uid"() AS "uid") = "user_id"));



CREATE POLICY "Enable update for service role" ON "public"."fixtures_matches" FOR UPDATE TO "service_role" USING (true);



CREATE POLICY "Enable users to view their own data only" ON "public"."notifications" FOR SELECT TO "authenticated" USING ((( SELECT "auth"."uid"() AS "uid") = "user_id"));



CREATE POLICY "Public profiles are viewable by everyone." ON "public"."profiles" FOR SELECT USING (true);



CREATE POLICY "Service can manage all subscriptions" ON "public"."subscriptions" USING (("auth"."role"() = 'service_role'::"text"));



CREATE POLICY "Users can insert their own profile." ON "public"."profiles" FOR INSERT WITH CHECK ((( SELECT "auth"."uid"() AS "uid") = "id"));



CREATE POLICY "Users can update own profile." ON "public"."profiles" FOR UPDATE USING (("auth"."uid"() = "id"));



CREATE POLICY "Users can view own subscription" ON "public"."subscriptions" FOR SELECT USING (("auth"."uid"() = "user_id"));



ALTER TABLE "public"."collections" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."config" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."content" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."feedback" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."fixtures_leagues" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."fixtures_matches" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."fixtures_rounds" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."fixtures_seasons" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."fixtures_stats" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."fixtures_submissions" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."fixtures_tournaments" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."follows" ENABLE ROW LEVEL SECURITY;


CREATE POLICY "insert_league_if_member_or_not_part_of_any_leagues" ON "public"."fixtures_leagues" FOR INSERT WITH CHECK (((EXISTS ( SELECT 1
   FROM "public"."profiles" "p"
  WHERE (("p"."id" = "auth"."uid"()) AND ("p"."is_member" OR "p"."is_legacy_member")))) AND ("host" = "auth"."uid"())));



CREATE POLICY "insert_valid_submission" ON "public"."fixtures_submissions" FOR INSERT WITH CHECK ((("user_id" = "auth"."uid"()) AND (EXISTS ( SELECT 1
   FROM "public"."fixtures_matches" "m"
  WHERE ("m"."id" = "fixtures_submissions"."match_id")))));



ALTER TABLE "public"."legacy_subscriptions" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."notifications" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."profiles" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."promotions" ENABLE ROW LEVEL SECURITY;


CREATE POLICY "select_own_submissions" ON "public"."fixtures_submissions" FOR SELECT USING (("user_id" = "auth"."uid"()));



ALTER TABLE "public"."subscriptions" ENABLE ROW LEVEL SECURITY;


CREATE POLICY "update_valid_submission" ON "public"."fixtures_submissions" FOR UPDATE USING (("user_id" = "auth"."uid"())) WITH CHECK ((("user_id" = "auth"."uid"()) AND (EXISTS ( SELECT 1
   FROM "public"."fixtures_matches" "m"
  WHERE ("m"."id" = "fixtures_submissions"."match_id")))));





ALTER PUBLICATION "supabase_realtime" OWNER TO "postgres";








GRANT USAGE ON SCHEMA "private" TO "service_role";



GRANT USAGE ON SCHEMA "public" TO "postgres";
GRANT USAGE ON SCHEMA "public" TO "anon";
GRANT USAGE ON SCHEMA "public" TO "authenticated";
GRANT USAGE ON SCHEMA "public" TO "service_role";









































































































































































































GRANT ALL ON FUNCTION "public"."count_total_unique_players"() TO "anon";
GRANT ALL ON FUNCTION "public"."count_total_unique_players"() TO "authenticated";
GRANT ALL ON FUNCTION "public"."count_total_unique_players"() TO "service_role";



GRANT ALL ON FUNCTION "public"."get_league_current_round"("_league_id" "uuid") TO "anon";
GRANT ALL ON FUNCTION "public"."get_league_current_round"("_league_id" "uuid") TO "authenticated";
GRANT ALL ON FUNCTION "public"."get_league_current_round"("_league_id" "uuid") TO "service_role";



GRANT ALL ON FUNCTION "public"."get_user_ids_for_before_match_start"() TO "anon";
GRANT ALL ON FUNCTION "public"."get_user_ids_for_before_match_start"() TO "authenticated";
GRANT ALL ON FUNCTION "public"."get_user_ids_for_before_match_start"() TO "service_role";



GRANT ALL ON FUNCTION "public"."get_user_ids_for_correct_result_by_match"("_match_id" "uuid", "_home_score" integer, "_away_score" integer) TO "anon";
GRANT ALL ON FUNCTION "public"."get_user_ids_for_correct_result_by_match"("_match_id" "uuid", "_home_score" integer, "_away_score" integer) TO "authenticated";
GRANT ALL ON FUNCTION "public"."get_user_ids_for_correct_result_by_match"("_match_id" "uuid", "_home_score" integer, "_away_score" integer) TO "service_role";



GRANT ALL ON FUNCTION "public"."get_user_ids_for_deadline_by_round_id"("_round_id" "uuid") TO "anon";
GRANT ALL ON FUNCTION "public"."get_user_ids_for_deadline_by_round_id"("_round_id" "uuid") TO "authenticated";
GRANT ALL ON FUNCTION "public"."get_user_ids_for_deadline_by_round_id"("_round_id" "uuid") TO "service_role";



GRANT ALL ON FUNCTION "public"."get_user_ids_for_new_round"() TO "anon";
GRANT ALL ON FUNCTION "public"."get_user_ids_for_new_round"() TO "authenticated";
GRANT ALL ON FUNCTION "public"."get_user_ids_for_new_round"() TO "service_role";



GRANT ALL ON FUNCTION "public"."get_user_ids_for_round_summary_by_round_id"("_round_id" "uuid") TO "anon";
GRANT ALL ON FUNCTION "public"."get_user_ids_for_round_summary_by_round_id"("_round_id" "uuid") TO "authenticated";
GRANT ALL ON FUNCTION "public"."get_user_ids_for_round_summary_by_round_id"("_round_id" "uuid") TO "service_role";



GRANT ALL ON FUNCTION "public"."get_user_leagues_with_members"() TO "anon";
GRANT ALL ON FUNCTION "public"."get_user_leagues_with_members"() TO "authenticated";
GRANT ALL ON FUNCTION "public"."get_user_leagues_with_members"() TO "service_role";



GRANT ALL ON FUNCTION "public"."handle_new_user"() TO "anon";
GRANT ALL ON FUNCTION "public"."handle_new_user"() TO "authenticated";
GRANT ALL ON FUNCTION "public"."handle_new_user"() TO "service_role";



GRANT ALL ON FUNCTION "public"."is_email_registered"("email" "text") TO "anon";
GRANT ALL ON FUNCTION "public"."is_email_registered"("email" "text") TO "authenticated";
GRANT ALL ON FUNCTION "public"."is_email_registered"("email" "text") TO "service_role";



GRANT ALL ON FUNCTION "public"."join_league"("id" "uuid", "password" "text") TO "anon";
GRANT ALL ON FUNCTION "public"."join_league"("id" "uuid", "password" "text") TO "authenticated";
GRANT ALL ON FUNCTION "public"."join_league"("id" "uuid", "password" "text") TO "service_role";



GRANT ALL ON FUNCTION "public"."leave_league"("_league_id" "uuid") TO "anon";
GRANT ALL ON FUNCTION "public"."leave_league"("_league_id" "uuid") TO "authenticated";
GRANT ALL ON FUNCTION "public"."leave_league"("_league_id" "uuid") TO "service_role";



GRANT ALL ON FUNCTION "public"."recalculate_follow_counts"() TO "anon";
GRANT ALL ON FUNCTION "public"."recalculate_follow_counts"() TO "authenticated";
GRANT ALL ON FUNCTION "public"."recalculate_follow_counts"() TO "service_role";



GRANT ALL ON FUNCTION "public"."trigger_join_league_for_host"() TO "anon";
GRANT ALL ON FUNCTION "public"."trigger_join_league_for_host"() TO "authenticated";
GRANT ALL ON FUNCTION "public"."trigger_join_league_for_host"() TO "service_role";



GRANT ALL ON FUNCTION "public"."update_expo_push_token"("_user_id" "uuid", "_token" "text", "_method" "public"."push_token_method") TO "anon";
GRANT ALL ON FUNCTION "public"."update_expo_push_token"("_user_id" "uuid", "_token" "text", "_method" "public"."push_token_method") TO "authenticated";
GRANT ALL ON FUNCTION "public"."update_expo_push_token"("_user_id" "uuid", "_token" "text", "_method" "public"."push_token_method") TO "service_role";



GRANT ALL ON FUNCTION "public"."update_fixtures_stats_latest_round"() TO "anon";
GRANT ALL ON FUNCTION "public"."update_fixtures_stats_latest_round"() TO "authenticated";
GRANT ALL ON FUNCTION "public"."update_fixtures_stats_latest_round"() TO "service_role";



GRANT ALL ON FUNCTION "public"."update_fixtures_submissions_updated_at"() TO "anon";
GRANT ALL ON FUNCTION "public"."update_fixtures_submissions_updated_at"() TO "authenticated";
GRANT ALL ON FUNCTION "public"."update_fixtures_submissions_updated_at"() TO "service_role";



GRANT ALL ON FUNCTION "public"."update_follow_counts"() TO "anon";
GRANT ALL ON FUNCTION "public"."update_follow_counts"() TO "authenticated";
GRANT ALL ON FUNCTION "public"."update_follow_counts"() TO "service_role";



GRANT ALL ON FUNCTION "public"."update_submission_points"() TO "anon";
GRANT ALL ON FUNCTION "public"."update_submission_points"() TO "authenticated";
GRANT ALL ON FUNCTION "public"."update_submission_points"() TO "service_role";



GRANT ALL ON FUNCTION "public"."upload_avatar"("image" "bytea", "mime_type" "text", "extension" "text") TO "anon";
GRANT ALL ON FUNCTION "public"."upload_avatar"("image" "bytea", "mime_type" "text", "extension" "text") TO "authenticated";
GRANT ALL ON FUNCTION "public"."upload_avatar"("image" "bytea", "mime_type" "text", "extension" "text") TO "service_role";

































GRANT SELECT,INSERT,DELETE ON TABLE "private"."fixtures_leagues_members" TO "service_role";



GRANT ALL ON TABLE "public"."fixtures_matches" TO "anon";
GRANT ALL ON TABLE "public"."fixtures_matches" TO "authenticated";
GRANT ALL ON TABLE "public"."fixtures_matches" TO "service_role";



GRANT ALL ON TABLE "public"."fixtures_rounds" TO "anon";
GRANT ALL ON TABLE "public"."fixtures_rounds" TO "authenticated";
GRANT ALL ON TABLE "public"."fixtures_rounds" TO "service_role";



GRANT ALL ON TABLE "public"."fixtures_submissions" TO "anon";
GRANT ALL ON TABLE "public"."fixtures_submissions" TO "authenticated";
GRANT ALL ON TABLE "public"."fixtures_submissions" TO "service_role";



GRANT ALL ON TABLE "public"."admin_stats_fixtures_rounds" TO "anon";
GRANT ALL ON TABLE "public"."admin_stats_fixtures_rounds" TO "authenticated";
GRANT ALL ON TABLE "public"."admin_stats_fixtures_rounds" TO "service_role";



GRANT ALL ON TABLE "public"."profiles" TO "anon";
GRANT ALL ON TABLE "public"."profiles" TO "authenticated";
GRANT ALL ON TABLE "public"."profiles" TO "service_role";



GRANT ALL ON TABLE "public"."admin_stats_profiles_fan_of" TO "anon";
GRANT ALL ON TABLE "public"."admin_stats_profiles_fan_of" TO "authenticated";
GRANT ALL ON TABLE "public"."admin_stats_profiles_fan_of" TO "service_role";



GRANT ALL ON TABLE "public"."collections" TO "anon";
GRANT ALL ON TABLE "public"."collections" TO "authenticated";
GRANT ALL ON TABLE "public"."collections" TO "service_role";



GRANT ALL ON TABLE "public"."config" TO "anon";
GRANT ALL ON TABLE "public"."config" TO "authenticated";
GRANT ALL ON TABLE "public"."config" TO "service_role";



GRANT ALL ON TABLE "public"."content" TO "anon";
GRANT ALL ON TABLE "public"."content" TO "authenticated";
GRANT ALL ON TABLE "public"."content" TO "service_role";



GRANT ALL ON SEQUENCE "public"."content_id_seq" TO "anon";
GRANT ALL ON SEQUENCE "public"."content_id_seq" TO "authenticated";
GRANT ALL ON SEQUENCE "public"."content_id_seq" TO "service_role";



GRANT ALL ON TABLE "public"."feedback" TO "anon";
GRANT ALL ON TABLE "public"."feedback" TO "authenticated";
GRANT ALL ON TABLE "public"."feedback" TO "service_role";



GRANT ALL ON SEQUENCE "public"."feedback_id_seq" TO "anon";
GRANT ALL ON SEQUENCE "public"."feedback_id_seq" TO "authenticated";
GRANT ALL ON SEQUENCE "public"."feedback_id_seq" TO "service_role";



GRANT ALL ON TABLE "public"."fixtures_current_round_leaderboard" TO "anon";
GRANT ALL ON TABLE "public"."fixtures_current_round_leaderboard" TO "authenticated";
GRANT ALL ON TABLE "public"."fixtures_current_round_leaderboard" TO "service_role";



GRANT ALL ON TABLE "public"."fixtures_leaderboard" TO "anon";
GRANT ALL ON TABLE "public"."fixtures_leaderboard" TO "authenticated";
GRANT ALL ON TABLE "public"."fixtures_leaderboard" TO "service_role";



GRANT ALL ON TABLE "public"."fixtures_leagues" TO "anon";
GRANT ALL ON TABLE "public"."fixtures_leagues" TO "service_role";
GRANT INSERT ON TABLE "public"."fixtures_leagues" TO "authenticated";



GRANT SELECT("created_at") ON TABLE "public"."fixtures_leagues" TO PUBLIC;
GRANT SELECT("created_at") ON TABLE "public"."fixtures_leagues" TO "authenticated";



GRANT SELECT("name") ON TABLE "public"."fixtures_leagues" TO PUBLIC;
GRANT SELECT("name") ON TABLE "public"."fixtures_leagues" TO "authenticated";



GRANT SELECT("host") ON TABLE "public"."fixtures_leagues" TO PUBLIC;
GRANT SELECT("host") ON TABLE "public"."fixtures_leagues" TO "authenticated";



GRANT SELECT("id") ON TABLE "public"."fixtures_leagues" TO PUBLIC;
GRANT SELECT("id") ON TABLE "public"."fixtures_leagues" TO "authenticated";



GRANT ALL ON TABLE "public"."fixtures_seasons" TO "anon";
GRANT ALL ON TABLE "public"."fixtures_seasons" TO "authenticated";
GRANT ALL ON TABLE "public"."fixtures_seasons" TO "service_role";



GRANT ALL ON TABLE "public"."fixtures_stats" TO "anon";
GRANT ALL ON TABLE "public"."fixtures_stats" TO "authenticated";
GRANT ALL ON TABLE "public"."fixtures_stats" TO "service_role";



GRANT ALL ON TABLE "public"."fixtures_tournaments" TO "anon";
GRANT ALL ON TABLE "public"."fixtures_tournaments" TO "authenticated";
GRANT ALL ON TABLE "public"."fixtures_tournaments" TO "service_role";



GRANT ALL ON TABLE "public"."follows" TO "anon";
GRANT ALL ON TABLE "public"."follows" TO "authenticated";
GRANT ALL ON TABLE "public"."follows" TO "service_role";



GRANT ALL ON TABLE "public"."legacy_subscriptions" TO "anon";
GRANT ALL ON TABLE "public"."legacy_subscriptions" TO "authenticated";
GRANT ALL ON TABLE "public"."legacy_subscriptions" TO "service_role";



GRANT ALL ON TABLE "public"."notifications" TO "anon";
GRANT ALL ON TABLE "public"."notifications" TO "authenticated";
GRANT ALL ON TABLE "public"."notifications" TO "service_role";



GRANT ALL ON TABLE "public"."promotions" TO "anon";
GRANT ALL ON TABLE "public"."promotions" TO "authenticated";
GRANT ALL ON TABLE "public"."promotions" TO "service_role";



GRANT ALL ON SEQUENCE "public"."promotions_id_seq" TO "anon";
GRANT ALL ON SEQUENCE "public"."promotions_id_seq" TO "authenticated";
GRANT ALL ON SEQUENCE "public"."promotions_id_seq" TO "service_role";



GRANT ALL ON TABLE "public"."subscriptions" TO "anon";
GRANT ALL ON TABLE "public"."subscriptions" TO "authenticated";
GRANT ALL ON TABLE "public"."subscriptions" TO "service_role";









ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" GRANT ALL ON SEQUENCES  TO "postgres";
ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" GRANT ALL ON SEQUENCES  TO "anon";
ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" GRANT ALL ON SEQUENCES  TO "authenticated";
ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" GRANT ALL ON SEQUENCES  TO "service_role";






ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" GRANT ALL ON FUNCTIONS  TO "postgres";
ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" GRANT ALL ON FUNCTIONS  TO "anon";
ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" GRANT ALL ON FUNCTIONS  TO "authenticated";
ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" GRANT ALL ON FUNCTIONS  TO "service_role";






ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" GRANT ALL ON TABLES  TO "postgres";
ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" GRANT ALL ON TABLES  TO "anon";
ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" GRANT ALL ON TABLES  TO "authenticated";
ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" GRANT ALL ON TABLES  TO "service_role";






























revoke delete on table "public"."fixtures_leagues" from "authenticated";

revoke references on table "public"."fixtures_leagues" from "authenticated";

revoke select on table "public"."fixtures_leagues" from "authenticated";

revoke trigger on table "public"."fixtures_leagues" from "authenticated";

revoke truncate on table "public"."fixtures_leagues" from "authenticated";

revoke update on table "public"."fixtures_leagues" from "authenticated";

CREATE TRIGGER on_auth_user_created AFTER INSERT ON auth.users FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();


  create policy "Allow user to update avatar in their own bucket"
  on "storage"."objects"
  as permissive
  for update
  to public
using (((bucket_id = 'avatars'::text) AND (( SELECT (auth.uid())::text AS uid) = (storage.foldername(name))[1])));



  create policy "Allow user to upload avatar in their own bucket"
  on "storage"."objects"
  as permissive
  for insert
  to public
with check (((bucket_id = 'avatars'::text) AND (( SELECT (auth.uid())::text AS uid) = (storage.foldername(name))[1])));



  create policy "Allow users to delete their own avatar"
  on "storage"."objects"
  as permissive
  for delete
  to authenticated
using (((bucket_id = 'avatars'::text) AND (( SELECT (auth.uid())::text AS uid) = (storage.foldername(name))[1])));



  create policy "Avatar images are publicly accessible."
  on "storage"."objects"
  as permissive
  for select
  to public
using ((bucket_id = 'avatars'::text));



