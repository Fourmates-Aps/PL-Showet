-- Podcast categories ARE the `collections` rows (content.collection → collections.id).
-- Give collections an explicit ordering for the app's browse tiles, and retire the
-- short-lived podcast_category_covers table (covers now live on collections.image).
--
-- collections already has a public read policy ("Enable read access for all users")
-- and RLS enabled; only the service role (admin API) can write. No RLS change needed.

alter table public.collections
  add column if not exists sort_order integer not null default 0;

drop table if exists public.podcast_category_covers;
