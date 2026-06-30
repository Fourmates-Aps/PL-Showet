import { MediaHlsSegmentFormat, MediaHlsVideoSegmentFormat, MediaInfo, MediaStreamType } from "react-native-google-cast";

type GetChromecastMediaInfoResponse = Pick<MediaInfo, "contentType" | "streamType" | "hlsSegmentFormat" | "hlsVideoSegmentFormat"> | undefined;

/**
 * Gets the correct media info for the given media type for Chromecast
 */
export const getChromecastMediaInfo = (isVideo: boolean): GetChromecastMediaInfoResponse => {

  const contentSpecificMediaInfo = isVideo
    ? {
      hlsSegmentFormat: MediaHlsSegmentFormat.FMP4,
      hlsVideoSegmentFormat: MediaHlsVideoSegmentFormat.FMP4,
    }
    : {};

  return {
    contentType: "application/x-mpegURL",
    streamType: MediaStreamType.BUFFERED,
    ...contentSpecificMediaInfo,
  }
}