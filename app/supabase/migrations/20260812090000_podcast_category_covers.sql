-- Admin-editable cover image per podcast category (the four shows shown as
-- browse tiles on the Podcasts page). Admin (service role) sets the image; the
-- app reads it for the matching category key, falling back to the first
-- episode's artwork when no cover is set.
create table if not exists public.podcast_category_covers (
  category text primary key,
  image text,
  updated_at timestamptz not null default now()
);

alter table public.podcast_category_covers enable row level security;

-- Cover art is public — anyone signed in (or anon) may read it.
drop policy if exists "podcast_category_covers_read" on public.podcast_category_covers;
create policy "podcast_category_covers_read" on public.podcast_category_covers
  for select using (true);

-- No insert/update/delete policy: only the service role (admin API) may write,
-- which bypasses RLS.
