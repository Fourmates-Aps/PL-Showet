-- Podcast paywall: per-episode video gating (Phase 2) + signed Mux playback (Phase 3).
--
-- video_premium:            episode is free as AUDIO but its VIDEO is members-only.
-- signed_playback_id:       Mux signed playback id for the audio track of gated content.
-- video_signed_playback_id: Mux signed playback id for the video track of gated content.
--
-- The public playback_id / video_playback_id columns stay for free content; premium
-- content is served via the signed ids + a short-lived JWT minted by the mux-token
-- edge function. Removing the public ids on premium assets is what revokes free access.

alter table "public"."content"
  add column if not exists "video_premium" boolean not null default false,
  add column if not exists "signed_playback_id" text,
  add column if not exists "video_signed_playback_id" text;
