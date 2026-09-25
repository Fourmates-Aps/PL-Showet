import { Content } from "@/components/content/types";

/**
 * The signed playback id for a track, or null.
 *
 * The video branch is only taken when the episode HAS a separate video asset.
 * Most premium episodes do not: one asset carries both tracks, `video_playback_id`
 * is null, and the signed counterpart of that single asset is `signed_playback_id`.
 * This deliberately mirrors how `publicId` is chosen in `resolvePlayback` — when
 * the two disagreed, a premium `content_type: "Video"` episode asked for a video
 * token that does not exist, no token was ever minted, and playback silently rode
 * on the public stream. That is invisible until the public id is revoked, at which
 * point those episodes stop playing for members entirely.
 */
const signedIdFor = (media: Content, video: boolean) =>
  video && media.video_playback_id ? media.video_signed_playback_id : media.signed_playback_id;

/** True when this track is served via a signed Mux playback id and needs a JWT. */
export const requiresSignedToken = (media: Content | null, video: boolean) => {
  if (!media) return false;
  return !!signedIdFor(media, video);
};

/** True when this track is members-only. Video is gated by either flag; audio only by `premium`. */
export const isPaywalled = (media: Content, video: boolean) => (video ? !!media.premium || !!media.video_premium : !!media.premium);

export type PlaybackMode =
  /** The real thing: a signed stream for a member, or free content. */
  | "full"
  /** The short public preview clip — everything a non-member may hear/see. */
  | "preview"
  /** Nothing playable: show the paywall or an error rather than a dead URL. */
  | "unavailable";

export interface Playback {
  url: string;
  mode: PlaybackMode;
  /**
   * True when an entitled viewer fell back to the public stream because their
   * token was missing. Playback works, but it should be reported: once the
   * public playback id is revoked this same case becomes `unavailable`.
   */
  degraded?: boolean;
}

const hls = (playbackId: string, token?: string) => `https://stream.mux.com/${playbackId}.m3u8${token ? `?token=${token}` : ""}`;

/**
 * Decides what a given viewer may actually play.
 *
 *   free content            → the public stream, exactly as before
 *   member, premium         → the signed stream (needs a JWT from `mux-token`)
 *   non-member, premium     → the 30-second public preview clip
 *   nothing available       → no url, so the caller shows a paywall or an error
 *
 * Non-members are never handed the full public stream any more: that is the
 * whole point of the preview clips. The one deliberate exception is an entitled
 * viewer whose token could not be minted (expired session, network blip, edge
 * function down). While the episode still HAS a public playback id we let them
 * through on it and mark the result `degraded` so it can be logged — that keeps
 * today's resilience. `public_revoked_at` tells us when that net is gone, and
 * from then on the same case is honestly `unavailable`.
 */
export const resolvePlayback = (
  media: Content | null,
  { video, token, entitled }: { video: boolean; token?: string; entitled: boolean },
): Playback => {
  if (!media) return { url: "", mode: "unavailable" };

  const publicId = video && media.video_playback_id ? media.video_playback_id : media.playback_id;

  if (!isPaywalled(media, video)) return { url: hls(publicId), mode: "full" };

  const signedId = signedIdFor(media, video);
  if (signedId && token) return { url: hls(signedId, token), mode: "full" };

  if (entitled) {
    /* Entitled but tokenless — see the note above. */
    if (!media.public_revoked_at && publicId) return { url: hls(publicId), mode: "full", degraded: true };
    return { url: "", mode: "unavailable" };
  }

  if (media.preview_playback_id) return { url: hls(media.preview_playback_id), mode: "preview" };

  return { url: "", mode: "unavailable" };
};

/**
 * How long a non-member may play before the paywall, in seconds.
 *
 * With a real preview clip the file itself is the limit, so this is now just UX
 * (when to show "Bliv medlem"), not the boundary it used to be.
 */
export const previewSeconds = (media: Content | null) => (media?.preview_seconds && media.preview_seconds > 0 ? media.preview_seconds : 30);
