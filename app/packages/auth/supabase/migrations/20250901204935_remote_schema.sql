drop extension if exists "pg_net";
set check_function_bodies = off;
CREATE OR REPLACE FUNCTION extensions.grant_pg_cron_access()
 RETURNS event_trigger
 LANGUAGE plpgsql
AS $function$
BEGIN
  IF EXISTS (
    SELECT
    FROM pg_event_trigger_ddl_commands() AS ev
    JOIN pg_extension AS ext
    ON ev.objid = ext.oid
    WHERE ext.extname = 'pg_cron'
  )
  THEN
    grant usage on schema cron to postgres with grant option;

    alter default privileges in schema cron grant all on tables to postgres with grant option;
    alter default privileges in schema cron grant all on functions to postgres with grant option;
    alter default privileges in schema cron grant all on sequences to postgres with grant option;

    alter default privileges for user supabase_admin in schema cron grant all
        on sequences to postgres with grant option;
    alter default privileges for user supabase_admin in schema cron grant all
        on tables to postgres with grant option;
    alter default privileges for user supabase_admin in schema cron grant all
        on functions to postgres with grant option;

    grant all privileges on all tables in schema cron to postgres with grant option;
    revoke all on table cron.job from postgres;
    grant select on table cron.job to postgres with grant option;
  END IF;
END;
$function$;
CREATE OR REPLACE FUNCTION extensions.grant_pg_net_access()
 RETURNS event_trigger
 LANGUAGE plpgsql
AS $function$
BEGIN
  IF EXISTS (
    SELECT 1
    FROM pg_event_trigger_ddl_commands() AS ev
    JOIN pg_extension AS ext
    ON ev.objid = ext.oid
    WHERE ext.extname = 'pg_net'
  )
  THEN
    IF NOT EXISTS (
      SELECT 1
      FROM pg_roles
      WHERE rolname = 'supabase_functions_admin'
    )
    THEN
      CREATE USER supabase_functions_admin NOINHERIT CREATEROLE LOGIN NOREPLICATION;
    END IF;

    GRANT USAGE ON SCHEMA net TO supabase_functions_admin, postgres, anon, authenticated, service_role;

    IF EXISTS (
      SELECT FROM pg_extension
      WHERE extname = 'pg_net'
      -- all versions in use on existing projects as of 2025-02-20
      -- version 0.12.0 onwards don't need these applied
      AND extversion IN ('0.2', '0.6', '0.7', '0.7.1', '0.8', '0.10.0', '0.11.0')
    ) THEN
      ALTER function net.http_get(url text, params jsonb, headers jsonb, timeout_milliseconds integer) SECURITY DEFINER;
      ALTER function net.http_post(url text, body jsonb, params jsonb, headers jsonb, timeout_milliseconds integer) SECURITY DEFINER;

      ALTER function net.http_get(url text, params jsonb, headers jsonb, timeout_milliseconds integer) SET search_path = net;
      ALTER function net.http_post(url text, body jsonb, params jsonb, headers jsonb, timeout_milliseconds integer) SET search_path = net;

      REVOKE ALL ON FUNCTION net.http_get(url text, params jsonb, headers jsonb, timeout_milliseconds integer) FROM PUBLIC;
      REVOKE ALL ON FUNCTION net.http_post(url text, body jsonb, params jsonb, headers jsonb, timeout_milliseconds integer) FROM PUBLIC;

      GRANT EXECUTE ON FUNCTION net.http_get(url text, params jsonb, headers jsonb, timeout_milliseconds integer) TO supabase_functions_admin, postgres, anon, authenticated, service_role;
      GRANT EXECUTE ON FUNCTION net.http_post(url text, body jsonb, params jsonb, headers jsonb, timeout_milliseconds integer) TO supabase_functions_admin, postgres, anon, authenticated, service_role;
    END IF;
  END IF;
END;
$function$;
create type "public"."Environment" as enum ('Development', 'Staging', 'Production');
create type "public"."Orientation" as enum ('Landscape', 'Portrait');
revoke delete on table "public"."collections" from "anon";
revoke insert on table "public"."collections" from "anon";
revoke references on table "public"."collections" from "anon";
revoke select on table "public"."collections" from "anon";
revoke trigger on table "public"."collections" from "anon";
revoke truncate on table "public"."collections" from "anon";
revoke update on table "public"."collections" from "anon";
revoke delete on table "public"."collections" from "authenticated";
revoke insert on table "public"."collections" from "authenticated";
revoke references on table "public"."collections" from "authenticated";
revoke select on table "public"."collections" from "authenticated";
revoke trigger on table "public"."collections" from "authenticated";
revoke truncate on table "public"."collections" from "authenticated";
revoke update on table "public"."collections" from "authenticated";
revoke delete on table "public"."collections" from "service_role";
revoke insert on table "public"."collections" from "service_role";
revoke references on table "public"."collections" from "service_role";
revoke select on table "public"."collections" from "service_role";
revoke trigger on table "public"."collections" from "service_role";
revoke truncate on table "public"."collections" from "service_role";
revoke update on table "public"."collections" from "service_role";
revoke delete on table "public"."content" from "anon";
revoke insert on table "public"."content" from "anon";
revoke references on table "public"."content" from "anon";
revoke select on table "public"."content" from "anon";
revoke trigger on table "public"."content" from "anon";
revoke truncate on table "public"."content" from "anon";
revoke update on table "public"."content" from "anon";
revoke delete on table "public"."content" from "authenticated";
revoke insert on table "public"."content" from "authenticated";
revoke references on table "public"."content" from "authenticated";
revoke select on table "public"."content" from "authenticated";
revoke trigger on table "public"."content" from "authenticated";
revoke truncate on table "public"."content" from "authenticated";
revoke update on table "public"."content" from "authenticated";
revoke delete on table "public"."content" from "service_role";
revoke insert on table "public"."content" from "service_role";
revoke references on table "public"."content" from "service_role";
revoke select on table "public"."content" from "service_role";
revoke trigger on table "public"."content" from "service_role";
revoke truncate on table "public"."content" from "service_role";
revoke update on table "public"."content" from "service_role";
revoke delete on table "public"."profiles" from "anon";
revoke insert on table "public"."profiles" from "anon";
revoke references on table "public"."profiles" from "anon";
revoke select on table "public"."profiles" from "anon";
revoke trigger on table "public"."profiles" from "anon";
revoke truncate on table "public"."profiles" from "anon";
revoke update on table "public"."profiles" from "anon";
revoke delete on table "public"."profiles" from "authenticated";
revoke insert on table "public"."profiles" from "authenticated";
revoke references on table "public"."profiles" from "authenticated";
revoke select on table "public"."profiles" from "authenticated";
revoke trigger on table "public"."profiles" from "authenticated";
revoke truncate on table "public"."profiles" from "authenticated";
revoke update on table "public"."profiles" from "authenticated";
revoke delete on table "public"."profiles" from "service_role";
revoke insert on table "public"."profiles" from "service_role";
revoke references on table "public"."profiles" from "service_role";
revoke select on table "public"."profiles" from "service_role";
revoke trigger on table "public"."profiles" from "service_role";
revoke truncate on table "public"."profiles" from "service_role";
revoke update on table "public"."profiles" from "service_role";
create table "public"."config" (
    "environment" "Environment" not null,
    "shouldDisplayFixtures" boolean not null default false,
    "minimumRequiredVersion" text,
    "isInAppPurchasesEnabled" boolean not null default true,
    "shouldDisplayFixturesStatOverview" boolean not null default false
      );
alter table "public"."config" enable row level security;
create table "public"."feedback" (
    "id" bigint generated by default as identity not null,
    "user_id" uuid,
    "created_at" timestamp with time zone not null default now(),
    "message" text not null,
    "allow_contact" boolean not null default false,
    "did_contact" boolean not null default false
      );
alter table "public"."feedback" enable row level security;
create table "public"."fixtures_matches" (
    "id" uuid not null default gen_random_uuid(),
    "round_id" uuid,
    "home_team" smallint not null,
    "home_score" smallint not null default '0'::smallint,
    "away_team" smallint not null,
    "away_score" smallint not null default '0'::smallint,
    "motw" boolean not null default false,
    "starts_at" timestamp with time zone not null,
    "sportsmonks_id" integer not null,
    "finished" boolean not null default false
      );
alter table "public"."fixtures_matches" enable row level security;
create table "public"."fixtures_rounds" (
    "id" uuid not null default gen_random_uuid(),
    "season_id" uuid not null default gen_random_uuid(),
    "starts_at" timestamp with time zone not null default now(),
    "ends_at" timestamp with time zone not null,
    "number" smallint not null default '0'::smallint,
    "published" boolean not null default false
      );
alter table "public"."fixtures_rounds" enable row level security;
create table "public"."fixtures_seasons" (
    "id" uuid not null default gen_random_uuid(),
    "created_at" timestamp with time zone not null default now(),
    "tournament_id" uuid not null,
    "sportsmonks_id" integer not null,
    "next_round_starts_at" timestamp with time zone not null,
    "ends_at" timestamp with time zone not null
      );
alter table "public"."fixtures_seasons" enable row level security;
create table "public"."fixtures_submissions" (
    "id" bigint generated by default as identity not null,
    "created_at" timestamp with time zone not null default now(),
    "user_id" uuid not null default auth.uid(),
    "match_id" uuid not null,
    "home_score" smallint not null,
    "away_score" smallint not null,
    "points" smallint not null default '0'::smallint
      );
alter table "public"."fixtures_submissions" enable row level security;
create table "public"."fixtures_tournaments" (
    "id" uuid not null default gen_random_uuid(),
    "name" text not null,
    "created_at" timestamp with time zone not null default now(),
    "round_interval" integer,
    "min_matches_per_round" smallint not null default '0'::smallint,
    "sportsmonks_id" integer not null,
    "max_matches_per_round" smallint not null default '0'::smallint
      );
alter table "public"."fixtures_tournaments" enable row level security;
create table "public"."promotions" (
    "id" bigint generated by default as identity not null,
    "created_at" timestamp with time zone not null default now(),
    "title" text not null,
    "description" text not null,
    "image" text not null,
    "href" text not null,
    "show_to_non_members" boolean not null default true,
    "show_to_members" boolean not null default false
      );
alter table "public"."promotions" enable row level security;
create table "public"."subscriptions" (
    "user_id" uuid not null,
    "revenuecat_user_id" text not null,
    "original_app_user_id" text,
    "first_seen" timestamp with time zone,
    "management_url" text,
    "status" text not null default 'active'::text,
    "current_product_id" text,
    "current_store" text,
    "current_period_start" timestamp with time zone,
    "current_period_end" timestamp with time zone,
    "grace_period_expires_date" timestamp with time zone,
    "billing_issues_detected_at" timestamp with time zone,
    "auto_resume_date" timestamp with time zone,
    "cancel_at_period_end" boolean default false,
    "is_sandbox" boolean default false,
    "ownership_type" text,
    "created_at" timestamp with time zone default now(),
    "updated_at" timestamp with time zone default now()
      );
alter table "public"."subscriptions" enable row level security;
alter table "public"."collections" add column "blurhash" text default ''::text;
alter table "public"."collections" add column "featured" boolean not null default false;
alter table "public"."collections" add column "image" text;
alter table "public"."collections" add column "message" text;
alter table "public"."content" drop column "collection_episode";
alter table "public"."content" drop column "exclusive";
alter table "public"."content" add column "blurhash" text;
alter table "public"."content" add column "episode" numeric;
alter table "public"."content" add column "featured" boolean not null default false;
alter table "public"."content" add column "hidden" boolean not null default false;
alter table "public"."content" add column "orientation" "Orientation" not null default 'Portrait'::"Orientation";
alter table "public"."content" add column "premium" boolean not null default false;
alter table "public"."content" add column "published" boolean not null default true;
alter table "public"."content" add column "season" numeric;
alter table "public"."content" add column "video_playback_id" text;
alter table "public"."profiles" add column "email" text;
CREATE UNIQUE INDEX config_pkey ON public.config USING btree (environment);
CREATE UNIQUE INDEX feedback_pkey ON public.feedback USING btree (id);
CREATE UNIQUE INDEX fixtures_matches_pkey ON public.fixtures_matches USING btree (id);
CREATE UNIQUE INDEX fixtures_matches_sportsmonks_id_key ON public.fixtures_matches USING btree (sportsmonks_id);
CREATE UNIQUE INDEX fixtures_rounds_pkey ON public.fixtures_rounds USING btree (id);
CREATE UNIQUE INDEX fixtures_seasons_pkey ON public.fixtures_seasons USING btree (id);
CREATE INDEX fixtures_submissions_match_idx ON public.fixtures_submissions USING btree (match_id);
CREATE UNIQUE INDEX fixtures_submissions_pkey ON public.fixtures_submissions USING btree (id);
CREATE UNIQUE INDEX fixtures_tournaments_pkey ON public.fixtures_tournaments USING btree (id);
CREATE UNIQUE INDEX fixtures_tournaments_sportsmonks_season_id_key ON public.fixtures_tournaments USING btree (sportsmonks_id);
CREATE UNIQUE INDEX profiles_email_key ON public.profiles USING btree (email);
CREATE UNIQUE INDEX promotions_pkey ON public.promotions USING btree (id);
CREATE UNIQUE INDEX subscriptions_pkey ON public.subscriptions USING btree (user_id);
CREATE UNIQUE INDEX subscriptions_revenuecat_user_id_key ON public.subscriptions USING btree (revenuecat_user_id);
alter table "public"."config" add constraint "config_pkey" PRIMARY KEY using index "config_pkey";
alter table "public"."feedback" add constraint "feedback_pkey" PRIMARY KEY using index "feedback_pkey";
alter table "public"."fixtures_matches" add constraint "fixtures_matches_pkey" PRIMARY KEY using index "fixtures_matches_pkey";
alter table "public"."fixtures_rounds" add constraint "fixtures_rounds_pkey" PRIMARY KEY using index "fixtures_rounds_pkey";
alter table "public"."fixtures_seasons" add constraint "fixtures_seasons_pkey" PRIMARY KEY using index "fixtures_seasons_pkey";
alter table "public"."fixtures_submissions" add constraint "fixtures_submissions_pkey" PRIMARY KEY using index "fixtures_submissions_pkey";
alter table "public"."fixtures_tournaments" add constraint "fixtures_tournaments_pkey" PRIMARY KEY using index "fixtures_tournaments_pkey";
alter table "public"."promotions" add constraint "promotions_pkey" PRIMARY KEY using index "promotions_pkey";
alter table "public"."subscriptions" add constraint "subscriptions_pkey" PRIMARY KEY using index "subscriptions_pkey";
alter table "public"."config" add constraint "config_isInAppPurchasesEnabled_check" CHECK (("isInAppPurchasesEnabled" = ANY (ARRAY[true, false]))) not valid;
alter table "public"."config" validate constraint "config_isInAppPurchasesEnabled_check";
alter table "public"."content" add constraint "content_featured_check" CHECK ((featured = ANY (ARRAY[true, false]))) not valid;
alter table "public"."content" validate constraint "content_featured_check";
alter table "public"."content" add constraint "content_hidden_check" CHECK ((hidden = ANY (ARRAY[true, false]))) not valid;
alter table "public"."content" validate constraint "content_hidden_check";
alter table "public"."content" add constraint "content_premium_check" CHECK ((premium = ANY (ARRAY[true, false]))) not valid;
alter table "public"."content" validate constraint "content_premium_check";
alter table "public"."content" add constraint "content_published_check" CHECK ((published = ANY (ARRAY[true, false]))) not valid;
alter table "public"."content" validate constraint "content_published_check";
alter table "public"."feedback" add constraint "feedback_user_id_fkey" FOREIGN KEY (user_id) REFERENCES auth.users(id) ON UPDATE CASCADE ON DELETE CASCADE not valid;
alter table "public"."feedback" validate constraint "feedback_user_id_fkey";
alter table "public"."fixtures_matches" add constraint "fixtures_matches_round_id_fkey" FOREIGN KEY (round_id) REFERENCES fixtures_rounds(id) ON UPDATE CASCADE ON DELETE CASCADE not valid;
alter table "public"."fixtures_matches" validate constraint "fixtures_matches_round_id_fkey";
alter table "public"."fixtures_matches" add constraint "fixtures_matches_sportsmonks_id_key" UNIQUE using index "fixtures_matches_sportsmonks_id_key";
alter table "public"."fixtures_rounds" add constraint "fixtures_rounds_season_id_fkey" FOREIGN KEY (season_id) REFERENCES fixtures_seasons(id) ON UPDATE CASCADE ON DELETE CASCADE not valid;
alter table "public"."fixtures_rounds" validate constraint "fixtures_rounds_season_id_fkey";
alter table "public"."fixtures_seasons" add constraint "fixtures_seasons_tournament_id_fkey" FOREIGN KEY (tournament_id) REFERENCES fixtures_tournaments(id) ON UPDATE CASCADE ON DELETE CASCADE not valid;
alter table "public"."fixtures_seasons" validate constraint "fixtures_seasons_tournament_id_fkey";
alter table "public"."fixtures_submissions" add constraint "fixtures_submissions_match_id_fkey" FOREIGN KEY (match_id) REFERENCES fixtures_matches(id) ON UPDATE CASCADE ON DELETE RESTRICT not valid;
alter table "public"."fixtures_submissions" validate constraint "fixtures_submissions_match_id_fkey";
alter table "public"."fixtures_submissions" add constraint "fixtures_submissions_user_id_fkey" FOREIGN KEY (user_id) REFERENCES profiles(id) ON UPDATE CASCADE ON DELETE CASCADE not valid;
alter table "public"."fixtures_submissions" validate constraint "fixtures_submissions_user_id_fkey";
alter table "public"."fixtures_tournaments" add constraint "fixtures_tournaments_sportsmonks_season_id_key" UNIQUE using index "fixtures_tournaments_sportsmonks_season_id_key";
alter table "public"."profiles" add constraint "profiles_email_key" UNIQUE using index "profiles_email_key";
alter table "public"."subscriptions" add constraint "subscriptions_current_store_check" CHECK ((current_store = ANY (ARRAY['app_store'::text, 'play_store'::text, 'promotional'::text, 'amazon'::text, 'stripe'::text]))) not valid;
alter table "public"."subscriptions" validate constraint "subscriptions_current_store_check";
alter table "public"."subscriptions" add constraint "subscriptions_ownership_type_check" CHECK ((ownership_type = ANY (ARRAY['PURCHASED'::text, 'FAMILY_SHARED'::text, 'GIFTED'::text]))) not valid;
alter table "public"."subscriptions" validate constraint "subscriptions_ownership_type_check";
alter table "public"."subscriptions" add constraint "subscriptions_revenuecat_user_id_key" UNIQUE using index "subscriptions_revenuecat_user_id_key";
alter table "public"."subscriptions" add constraint "subscriptions_status_check" CHECK ((status = ANY (ARRAY['active'::text, 'canceled'::text, 'expired'::text, 'grace_period'::text, 'billing_issue'::text]))) not valid;
alter table "public"."subscriptions" validate constraint "subscriptions_status_check";
alter table "public"."subscriptions" add constraint "subscriptions_user_id_fkey" FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE not valid;
alter table "public"."subscriptions" validate constraint "subscriptions_user_id_fkey";
set check_function_bodies = off;
CREATE OR REPLACE FUNCTION public.update_submission_points()
 RETURNS trigger
 LANGUAGE plpgsql
AS $function$
BEGIN
  IF (NEW.home_score IS DISTINCT FROM OLD.home_score)
     OR (NEW.away_score IS DISTINCT FROM OLD.away_score) THEN

    UPDATE fixtures_submissions s
    SET points = CASE
        -- exact result
        WHEN s.home_score = NEW.home_score AND s.away_score = NEW.away_score THEN 9

        -- correct outcome + correct goal difference
        WHEN (s.home_score - s.away_score) = (NEW.home_score - NEW.away_score) THEN 4

        -- correct outcome only
        WHEN ((s.home_score > s.away_score AND NEW.home_score > NEW.away_score)
              OR (s.home_score < s.away_score AND NEW.home_score < NEW.away_score)
              OR (s.home_score = s.away_score AND NEW.home_score = NEW.away_score)) THEN 3

        -- wrong prediction
        ELSE 0
    END
    WHERE s.match_id = NEW.id;

  END IF;

  RETURN NEW;
END;
$function$;
CREATE OR REPLACE FUNCTION public.handle_new_user()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
begin
  insert into public.profiles (id, full_name, avatar_url)
  values (new.id, new.raw_user_meta_data->>'full_name', new.raw_user_meta_data->>'avatar_url');
  
  insert into private.emails (address)
  values (new.email);
  
  return new;
end;
$function$;
CREATE OR REPLACE FUNCTION public.is_email_registered(email text)
 RETURNS boolean
 LANGUAGE plpgsql
 SECURITY DEFINER
AS $function$
DECLARE
    exists BOOLEAN;
BEGIN
    SELECT EXISTS (SELECT 1 FROM private.emails WHERE address = email)
    INTO exists;
    RETURN exists;
END;
$function$;
CREATE OR REPLACE FUNCTION public.upload_avatar(image bytea, mime_type text, extension text)
 RETURNS text
 LANGUAGE plpgsql
AS $function$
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
$function$;
create policy "Enable read access for all users"
  on "public"."collections"
  as permissive
  for select
  to public
using (true);
create policy "Enable read access for all users"
  on "public"."config"
  as permissive
  for select
  to public
using (true);
create policy "Enable read access for all users"
  on "public"."promotions"
  as permissive
  for select
  to public
using (true);
create policy "Service can manage all subscriptions"
  on "public"."subscriptions"
  as permissive
  for all
  to public
using ((auth.role() = 'service_role'::text));
create policy "Users can view own subscription"
  on "public"."subscriptions"
  as permissive
  for select
  to public
using ((auth.uid() = user_id));
CREATE TRIGGER trg_update_submission_points AFTER UPDATE OF home_score, away_score ON public.fixtures_matches FOR EACH ROW EXECUTE FUNCTION update_submission_points();
create policy "Enable read access for all users"
  on "public"."fixtures_matches"
  as permissive
  for select
  to public
using (true);
create policy "Enable read access for all users"
  on "public"."fixtures_rounds"
  as permissive
  for select
  to public
using (true);
create policy "Enable read access for all users"
  on "public"."fixtures_seasons"
  as permissive
  for select
  to public
using (true);
create policy "Enable read access for all users"
  on "public"."fixtures_tournaments"
  as permissive
  for select
  to public
using (true);