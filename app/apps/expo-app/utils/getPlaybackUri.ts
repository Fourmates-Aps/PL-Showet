import { Content } from "@/components/content/types";

/** True when this track is served via a signed Mux playback id and needs a JWT. */
export const requiresSignedToken = (media: Content | null, video: boolean) => {
  if (!media) return false;
  return !!(video ? media.video_signed_playback_id : media.signed_playback_id);
};

/**
 * Builds the Mux HLS URL. Signed (premium) content uses the signed playback id
 * plus a short-lived JWT from the `mux-token` edge function; free content uses
 * the public playback id with no token.
 */
export const getPlaybackUrl = (media: Content | null, video: boolean, token?: string) => {
  if (!media) return "";

  const signedId = video ? media.video_signed_playback_id : media.signed_playback_id;
  if (signedId && token) {
    return `https://stream.mux.com/${signedId}.m3u8?token=${token}`;
  }

  const playbackId = video && media.video_playback_id ? media.video_playback_id : media.playback_id;
  return `https://stream.mux.com/${playbackId}.m3u8`;
};
