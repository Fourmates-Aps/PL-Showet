import { Content } from "@/components/content/types";
import { MediaHlsSegmentFormat, MediaHlsVideoSegmentFormat, MediaInfo, MediaStreamType } from "react-native-google-cast";

type GetChromecastMediaMetadataResponse = MediaInfo["metadata"];

/**
 * Gets the Chromecast metadata for the given media
 */
export const getChromecastMediaMetadata = (media: Content): GetChromecastMediaMetadataResponse => ({
  type: "tvShow",
  title: media?.title ?? "",
  seriesTitle: "PL Showet",
  images: [{ url: media?.image ?? "" }],
  seasonNumber: media?.season ?? undefined,
  episodeNumber: media?.episode ?? undefined,
  broadcastDate: media?.created_at ?? undefined,
});