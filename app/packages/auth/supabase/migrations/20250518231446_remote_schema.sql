drop policy "Enable read access for all users" on "public"."collections";
alter table "public"."content" drop constraint "content_collection_fkey";
alter table "public"."collections" alter column "id" drop identity;
alter table "public"."collections" alter column "id" set data type text using "id"::text;
alter table "public"."collections" alter column "name" set data type text using "name"::text;
alter table "public"."content" add column "collection_episode" numeric;
alter table "public"."content" alter column "collection" set data type text using "collection"::text;
alter table "public"."content" add constraint "content_collection_fkey" FOREIGN KEY (collection) REFERENCES collections(id) ON UPDATE CASCADE not valid;
alter table "public"."content" validate constraint "content_collection_fkey";
