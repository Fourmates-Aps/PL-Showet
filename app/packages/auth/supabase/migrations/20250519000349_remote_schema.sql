alter table "public"."content" add column "duration" smallint not null;
alter table "public"."content" add constraint "content_duration_check" CHECK ((duration > 0)) not valid;
alter table "public"."content" validate constraint "content_duration_check";
