-- Podcast feed: byte size of each episode's downloadable audio rendition.
--
-- An RSS <enclosure> carries a `length` attribute holding the file's size in
-- bytes, and podcast apps show it as the download size before a listener
-- commits to downloading. The catalogue ranges from ~800 KB clips to ~240 MB
-- full episodes, so advertising a placeholder is meaningfully misleading.
--
-- Mux already reports this as `filesize` on the asset's static rendition. The
-- value is read and stored by the admin's /api/mux-static-renditions route and
-- emitted by the podcast-feed edge function. Nullable on purpose: a row only
-- gets a value once its `audio.m4a` has finished encoding, and the feed falls
-- back to "0" until then rather than blocking the episode from publishing.
--
-- bigint rather than integer: int4 tops out near 2.1 GB, which a long
-- high-bitrate episode could plausibly exceed.

alter table "public"."content"
  add column if not exists "audio_bytes" bigint;

comment on column "public"."content"."audio_bytes" is
  'Size in bytes of the Mux audio-only static rendition (audio.m4a), used as the RSS enclosure length. Populated by /api/mux-static-renditions.';
