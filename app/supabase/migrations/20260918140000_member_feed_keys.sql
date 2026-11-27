-- Per-member key for the private podcast feed.
--
-- Apple Podcasts and Pocket Casts fetch a feed anonymously — they cannot sign in —
-- so the feed URL itself has to carry the authority. Each member gets a long random
-- key; the feed and the audio redirect resolve it back to a user and then check
-- entitlement live, on every request, so a lapsed membership stops working at once
-- with no expiry to maintain.
--
-- WHY ITS OWN TABLE: `profiles` is readable by everyone
-- (`CREATE POLICY "Public profiles are viewable by everyone." ... USING (true)`),
-- so a key stored there could be read by any signed-in user — they could subscribe
-- as somebody else. This table is reachable only by the service role: RLS is on and
-- there are deliberately NO policies, and the client roles have their grants
-- revoked as a second lock. The app never queries it directly; it asks the
-- `member-feed-link` edge function for its own URL.
--
-- Rotation is the remedy for a leaked link: overwrite `key`, stamp `rotated_at`,
-- and the old URL stops resolving immediately.

create table if not exists "public"."member_feed_keys" (
  "user_id" uuid primary key references "public"."profiles" ("id") on delete cascade,
  "key" text not null unique,
  "created_at" timestamptz not null default now(),
  "rotated_at" timestamptz,
  -- Touched by the audio redirect: the only cheap signal that a key is being used
  -- from more places than one person plausibly listens from.
  "last_used_at" timestamptz
);

alter table "public"."member_feed_keys" enable row level security;

-- No policies on purpose. With RLS enabled and no policy, anon/authenticated can
-- read nothing; the service role bypasses RLS and is what the edge functions use.
revoke all on table "public"."member_feed_keys" from "anon", "authenticated";

comment on table "public"."member_feed_keys" is
  'Private podcast feed keys. Service-role only: the feed URL is a bearer credential, so no client may read another member''s key.';

comment on column "public"."member_feed_keys"."key" is
  'Random 32-byte base64url secret embedded in the member''s feed URL. Rotating it invalidates the old URL immediately.';

comment on column "public"."member_feed_keys"."last_used_at" is
  'Last time this key fetched audio. Signal for spotting a shared link; entitlement itself is checked live on every request.';
