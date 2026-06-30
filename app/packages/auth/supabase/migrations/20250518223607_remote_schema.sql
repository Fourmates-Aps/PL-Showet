alter table "public"."content" drop column "name";
alter table "public"."content" add column "image" text;
alter table "public"."content" add column "title" text not null;
