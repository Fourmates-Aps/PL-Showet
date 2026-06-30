revoke delete on table "logs"."notifications" from "anon";

revoke insert on table "logs"."notifications" from "anon";

revoke references on table "logs"."notifications" from "anon";

revoke select on table "logs"."notifications" from "anon";

revoke trigger on table "logs"."notifications" from "anon";

revoke truncate on table "logs"."notifications" from "anon";

revoke update on table "logs"."notifications" from "anon";

revoke delete on table "logs"."notifications" from "authenticated";

revoke insert on table "logs"."notifications" from "authenticated";

revoke references on table "logs"."notifications" from "authenticated";

revoke select on table "logs"."notifications" from "authenticated";

revoke trigger on table "logs"."notifications" from "authenticated";

revoke truncate on table "logs"."notifications" from "authenticated";

revoke update on table "logs"."notifications" from "authenticated";

revoke delete on table "logs"."notifications" from "service_role";

revoke insert on table "logs"."notifications" from "service_role";

revoke references on table "logs"."notifications" from "service_role";

revoke select on table "logs"."notifications" from "service_role";

revoke trigger on table "logs"."notifications" from "service_role";

revoke truncate on table "logs"."notifications" from "service_role";

revoke update on table "logs"."notifications" from "service_role";

alter table "logs"."notifications" drop constraint "notifications_pkey";

drop index if exists "logs"."notifications_pkey";

drop table "logs"."notifications";

drop schema if exists "logs";


