-- Spotify Open Access account-link bookkeeping.
--
-- Spotify is the source of truth for whether an account is linked; this row just
-- lets the app show "connected" and lets the entitlement-sync job know a user has
-- a Spotify partner_user_id to push entitlements to. Written only by the edge
-- functions (service role). Users may read their OWN row to render link status.
create table if not exists public.spotify_links (
  user_id          uuid primary key references auth.users (id) on delete cascade,
  -- The non-PII hashed id registered with Spotify (SHA-256, never the raw UUID).
  partner_user_id  text not null,
  linked_at        timestamptz not null default now(),
  updated_at       timestamptz not null default now()
);

alter table public.spotify_links enable row level security;

-- No insert/update/delete policy → only the service role writes (edge functions).
-- Each user may read their own link status to render the "Forbind Spotify" screen.
drop policy if exists "spotify_links_read_own" on public.spotify_links;
create policy "spotify_links_read_own" on public.spotify_links
  for select using (auth.uid() = user_id);

grant select on public.spotify_links to authenticated;
