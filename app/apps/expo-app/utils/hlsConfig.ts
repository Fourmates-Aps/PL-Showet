import Hls from "hls.js";

/**
 * Shared hls.js tuning for Mux video streams.
 *
 * By default hls.js seeds its bandwidth estimate at 500 kbps, so ABR starts on
 * the lowest rendition and only ramps up over several segments — the first
 * seconds look soft. We seed a ~3 Mbps estimate so it starts near an HD rung and
 * settles at the top rendition within a second or two.
 *
 * `capLevelToPlayerSize` is deliberately left off: the theater/fullscreen player
 * is large, and the point here is to pull the highest available rendition rather
 * than cap to the element's CSS size.
 *
 * NB: this only affects how fast/high ABR climbs among the renditions Mux
 * actually encoded. Assets ingested at `video_quality: "basic"` have a thin,
 * low-res ladder, so the real ceiling still comes from the Mux encoding tier.
 */
export const videoHlsConfig: ConstructorParameters<typeof Hls>[0] = {
  enableWorker: true,
  startLevel: -1, 
  abrEwmaDefaultEstimate: 3_000_000,
  maxBufferLength: 30,
};
