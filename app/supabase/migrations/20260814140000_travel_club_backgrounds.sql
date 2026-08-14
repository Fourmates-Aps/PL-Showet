-- Per-club background image for the Rejser (travel) trip cards. Separate from
-- `club_backgrounds` (the membership card) because the trip-card header is a wide
-- banner, so it needs differently-sized/cropped artwork. Admin (service role)
-- sets the image; both the public and protected Rejser routes read it for each
-- deal's home team.
create table if not exists public.travel_club_backgrounds (
  club text primary key,
  image text,
  updated_at timestamptz not null default now()
);

alter table public.travel_club_backgrounds enable row level security;

-- Trip-card art is public — anyone signed in (or anon on the public route) may read it.
drop policy if exists "travel_club_backgrounds_read" on public.travel_club_backgrounds;
create policy "travel_club_backgrounds_read" on public.travel_club_backgrounds
  for select using (true);

-- No insert/update/delete policy: only the service role (admin API) may write,
-- which bypasses RLS.
