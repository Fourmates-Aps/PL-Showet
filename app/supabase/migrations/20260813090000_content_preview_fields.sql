-- Per-episode preview control for premium content.
-- preview_seconds = 0 -> hard lock; > 0 -> teaser via a public preview clip.
-- preview_playback_id -> Mux public playback id of the first-N-seconds clip (nullable).
alter table public.content
  add column if not exists preview_seconds integer not null default 0,
  add column if not exists preview_playback_id text;
