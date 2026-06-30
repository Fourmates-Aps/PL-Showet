alter table "logs"."notifications" drop constraint "notifications_pkey";

drop index if exists "logs"."notifications_pkey";

drop table "logs"."notifications";

drop schema if exists "logs";


