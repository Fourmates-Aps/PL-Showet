alter table "private"."logs_notifications" drop constraint "private_logs_notifications_pkey";

drop index if exists "private"."private_logs_notifications_pkey";

drop table "private"."logs_notifications";


