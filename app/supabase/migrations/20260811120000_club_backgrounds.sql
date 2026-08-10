-- Per-club background image for the digital membership card.
-- Admin (service role) sets the image; the app reads it for the member's fan_of club.
create table if not exists public.club_backgrounds (
  club text primary key,
  image text,
  updated_at timestamptz not null default now()
);

alter table public.club_backgrounds enable row level security;

-- Card art is public — anyone signed in (or anon) may read it.
drop policy if exists "club_backgrounds_read" on public.club_backgrounds;
create policy "club_backgrounds_read" on public.club_backgrounds
  for select using (true);

-- No insert/update/delete policy: only the service role (admin API) may write,
-- which bypasses RLS.
