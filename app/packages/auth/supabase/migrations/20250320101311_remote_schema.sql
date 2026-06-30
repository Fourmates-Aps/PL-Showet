drop function if exists "public"."email_exists"(email_address text);
create table "public"."emails" (
    "email" text not null
);
alter table "public"."emails" enable row level security;
CREATE UNIQUE INDEX emails_pkey ON public.emails USING btree (email);
alter table "public"."emails" add constraint "emails_pkey" PRIMARY KEY using index "emails_pkey";
set check_function_bodies = off;
CREATE OR REPLACE FUNCTION public.check_email_exists(email_address text)
 RETURNS boolean
 LANGUAGE plpgsql
AS $function$
DECLARE
    exists BOOLEAN;
BEGIN
    SELECT EXISTS (SELECT 1 FROM public.emails WHERE email = email_address)
    INTO exists;
    RETURN exists;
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
  
  insert into public.emails (email)
  values (new.email);
  
  return new;
end;
$function$;
grant delete on table "public"."emails" to "anon";
grant insert on table "public"."emails" to "anon";
grant references on table "public"."emails" to "anon";
grant select on table "public"."emails" to "anon";
grant trigger on table "public"."emails" to "anon";
grant truncate on table "public"."emails" to "anon";
grant update on table "public"."emails" to "anon";
grant delete on table "public"."emails" to "authenticated";
grant insert on table "public"."emails" to "authenticated";
grant references on table "public"."emails" to "authenticated";
grant select on table "public"."emails" to "authenticated";
grant trigger on table "public"."emails" to "authenticated";
grant truncate on table "public"."emails" to "authenticated";
grant update on table "public"."emails" to "authenticated";
grant delete on table "public"."emails" to "service_role";
grant insert on table "public"."emails" to "service_role";
grant references on table "public"."emails" to "service_role";
grant select on table "public"."emails" to "service_role";
grant trigger on table "public"."emails" to "service_role";
grant truncate on table "public"."emails" to "service_role";
grant update on table "public"."emails" to "service_role";
create policy "deny_all"
on "public"."emails"
as permissive
for all
to public
using (false);
