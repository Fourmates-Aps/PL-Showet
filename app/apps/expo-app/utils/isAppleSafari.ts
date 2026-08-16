/**
 * True on Apple's WebKit — desktop Safari and every iOS/iPadOS browser (all of
 * which are WebKit under the hood). This is the ONLY place native HLS playback
 * should be preferred over hls.js:
 *
 *  - Native HLS genuinely works here.
 *  - hls.js on iOS trips CORS on Mux segments and error-loops into an OOM tab
 *    crash, so it must be avoided on Apple engines.
 *
 * Everywhere else, `canPlayType("application/vnd.apple.mpegurl")` is an
 * unreliable signal: desktop and Android Chrome return "maybe" but CANNOT
 * actually decode an HLS stream — setting el.src to the .m3u8 there fails with a
 * MEDIA_ERR_SRC_NOT_SUPPORTED and the player hangs. Those engines must use
 * hls.js (MSE), which is the standard, well-supported path.
 */
export const isAppleSafari = (): boolean => {
  if (typeof navigator === "undefined") return false;
  const ua = navigator.userAgent;
  // iPhone/iPad/iPod, plus iPadOS which masquerades as desktop Safari.
  const iOS = /iP(hone|ad|od)/.test(ua) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
  // navigator.vendor is "Apple Computer, Inc." only on WebKit/Safari — Chrome is
  // "Google Inc.", Firefox is "". Exclude the Chromium/Gecko-on-iOS wrappers.
  const appleWebKit = navigator.vendor === "Apple Computer, Inc." && !/CriOS|FxiOS|EdgiOS|Chrome|Chromium|Android|Edg\/|OPR\//.test(ua);
  return iOS || appleWebKit;
};
