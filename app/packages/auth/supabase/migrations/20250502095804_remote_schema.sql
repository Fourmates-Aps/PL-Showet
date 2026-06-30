create schema if not exists "private";
create table "private"."emails" (
    "address" text not null
);
alter table "private"."emails" enable row level security;
CREATE UNIQUE INDEX emails_pkey ON private.emails USING btree (address);
alter table "private"."emails" add constraint "emails_pkey" PRIMARY KEY using index "emails_pkey";
revoke delete on table "public"."emails" from "anon";
revoke insert on table "public"."emails" from "anon";
revoke references on table "public"."emails" from "anon";
revoke select on table "public"."emails" from "anon";
revoke trigger on table "public"."emails" from "anon";
revoke truncate on table "public"."emails" from "anon";
revoke update on table "public"."emails" from "anon";
revoke delete on table "public"."emails" from "authenticated";
revoke insert on table "public"."emails" from "authenticated";
revoke references on table "public"."emails" from "authenticated";
revoke select on table "public"."emails" from "authenticated";
revoke trigger on table "public"."emails" from "authenticated";
revoke truncate on table "public"."emails" from "authenticated";
revoke update on table "public"."emails" from "authenticated";
revoke delete on table "public"."emails" from "service_role";
revoke insert on table "public"."emails" from "service_role";
revoke references on table "public"."emails" from "service_role";
revoke select on table "public"."emails" from "service_role";
revoke trigger on table "public"."emails" from "service_role";
revoke truncate on table "public"."emails" from "service_role";
revoke update on table "public"."emails" from "service_role";
drop function if exists "public"."check_email_exists"(email_address text);
alter table "public"."emails" drop constraint "emails_pkey";
drop index if exists "public"."emails_pkey";
drop table "public"."emails";
set check_function_bodies = off;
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
