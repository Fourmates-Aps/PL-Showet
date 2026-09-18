import { Content } from "@/components/content/types";

/**
 * Artwork for an episode, safe for a premium row whose public playback id has been revoked.
 *
 * Order: the row's own `image` (what almost every row has), then a Mux frame.
 *
 * The Mux part is the reason this helper exists. A premium episode's public playback id stops
 * serving `image.mux.com` the moment it is revoked, and its signed id needs a token that an <Image>
 * cannot carry — so premium rows fall back to the **preview clip**, which is public by design and
 * outlives the revoke. Free rows keep using their own playback id exactly as before.
 *
 * Returns undefined when there is nothing to show, so callers can render their own placeholder
 * rather than an <Image> pointed at a dead url.
 */
export const episodeImage = (
  media: Pick<
    Content,
    "image" | "playback_id" | "video_playback_id" | "preview_playback_id" | "premium" | "video_premium" | "content_type"
  > | null,
  {
    width,
    time,
    start,
    gif = false,
    video = false,
    ext = "jpg",
  }: { width?: number; time?: number; start?: number; gif?: boolean; video?: boolean; ext?: "jpg" | "png" } = {},
): string | undefined => {
  if (!media) return undefined;
  if (media.image) return media.image;

  const wantsVideo = video || media.content_type === "Video";
  const paywalled = !!media.premium || (wantsVideo && !!media.video_premium);

  /* Never the full episode's public id for paywalled content: it dies on revoke. */
  const id = paywalled ? media.preview_playback_id : (wantsVideo && media.video_playback_id) || media.playback_id;
  if (!id) return undefined;

  const params = new URLSearchParams();
  if (time !== undefined) params.set("time", String(time));
  if (start !== undefined) params.set("start", String(start));
  if (width !== undefined) params.set("width", String(width));
  const query = params.toString();

  return `https://image.mux.com/${id}/${gif ? "animated.gif" : `thumbnail.${ext}`}${query ? `?${query}` : ""}`;
};
