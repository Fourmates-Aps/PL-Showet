-- Premium previews: the short public clip a non-member gets, and the audit trail
-- for revoking an episode's public playback id.
--
-- Today every asset is created with `playback_policy: ["public", "signed"]`, so a
-- premium episode's public playback id streams the FULL episode to anyone who
-- reads it from the API. The 30-second paywall is a client-side clock, not a
-- boundary. The fix is a genuine 30-second Mux clip (a separate, public asset)
-- for non-members, a signed url for members, and then deleting the full asset's
-- public playback id.
--
-- `preview_playback_id` and `preview_seconds` already exist in production — they
-- were added out-of-band and never captured in a migration, so the repo and the
-- database disagreed. `if not exists` makes this a no-op for them there while
-- still letting a fresh database build the table correctly.
--
-- `preview_asset_id`: a Mux clip encodes asynchronously, so the job that creates
-- it cannot read its playback id in the same request (and Vercel caps a route at
-- 30s). Storing the asset id lets a later pass find the clip and pick up its
-- playback id once Mux reports `ready` — and lets us replace or delete a clip
-- later without searching the Mux account for it.
--
-- `public_revoked_at`: records when the full asset's public playback id was
-- deleted. Deleting is one-way (Mux issues a NEW id if one is ever re-added), so
-- the revoke job uses this to avoid touching a row twice, and the admin can show
-- whether an episode is actually protected.

alter table "public"."content"
  add column if not exists "preview_playback_id" text,
  add column if not exists "preview_seconds" integer not null default 0,
  add column if not exists "preview_asset_id" text,
  add column if not exists "public_revoked_at" timestamptz;

comment on column "public"."content"."preview_playback_id" is
  'PUBLIC Mux playback id of the short preview clip shown to non-members. Safe to expose to anon clients. Populated by the admin preview job.';

comment on column "public"."content"."preview_seconds" is
  'Length of the preview clip in seconds. 0 means no preview has been configured for this row.';

comment on column "public"."content"."preview_asset_id" is
  'Mux asset id of the preview clip, so a later pass can read its playback id once encoding finishes, and so the clip can be replaced or deleted.';

comment on column "public"."content"."public_revoked_at" is
  'When the full asset''s PUBLIC playback id was deleted in Mux. Null means the episode is still publicly streamable. One-way: re-adding mints a new id.';

-- Premium rows get the 30-second preview the players already assume.
update "public"."content"
   set "preview_seconds" = 30
 where ("premium" or "video_premium")
   and "preview_seconds" = 0;
