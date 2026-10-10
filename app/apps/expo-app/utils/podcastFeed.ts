import { Platform, Share } from "react-native";
import { Linking } from "react-native";

/**
 * Hands a podcast feed to the listener's podcast app.
 *
 * Podcast apps subscribe to feeds, never to individual episodes, so "open this
 * elsewhere" is really "hand over a feed". Which feed depends on who is asking:
 * a member gets their private feed (every episode, premium included), everyone
 * else gets the public feed narrowed to the one episode in front of them.
 *
 * The two platforms differ because their capabilities do:
 *
 *  • iOS has the `podcast://` scheme, which opens Apple Podcasts with "Follow a
 *    Show by URL" already filled in — one tap.
 *  • Android registers no common scheme, but the major apps each register their
 *    own, so we try them in turn and the installed one wins. Only if none is
 *    installed does the listener see the share sheet, which offers Copy.
 *
 * Both paths use `openURL` and catch the rejection rather than asking
 * `canOpenURL` first. That is deliberate and load-bearing on both platforms:
 * iOS `canOpenURL` needs every scheme declared in `LSApplicationQueriesSchemes`,
 * and Android 11+ package visibility makes it return false for apps we have not
 * declared in `<queries>`. Starting an activity is not restricted the same way
 * (RN's `IntentModule.openURL` calls `startActivity` and only rejects when
 * nothing handles the intent), so the try/catch chain needs no manifest changes
 * and therefore no native rebuild.
 */

/** Same project the app's Supabase client uses — never a second hardcoded copy. */
const SUPABASE_URL = process.env.EXPO_PUBLIC_SUPABASE_PROJECT_URL ?? "";

const FEED_BASE = `${SUPABASE_URL}/functions/v1/podcast-feed`;

/** The public feed narrowed to one episode. */
export const episodeFeedUrl = (contentId: number) => `${FEED_BASE}?episode=${contentId}`;

/** The whole show, for a "follow PL Showet" entry point. */
export const showFeedUrl = () => FEED_BASE;

/**
 * `podcast://` takes the address without its scheme. Apple's own handler
 * re-adds `http://`, which is a documented quirk — the https form is what the
 * share sheet and the copy fallback offer, so a listener always has a working
 * URL even if the scheme misbehaves.
 */
const stripScheme = (url: string) => url.replace(/^https?:\/\//, "");

/**
 * Android subscribe schemes, most-used app first.
 *
 * Each is skipped in a single catch when the app is not installed, so a scheme
 * that turns out to be wrong costs one failed call and nothing else — there is
 * no way to verify these without the apps on a real device, which is what Phase
 * 4 is for. The share sheet at the end is what guarantees the button always
 * does something.
 */
const androidSubscribeUrls = (feedUrl: string): string[] => {
  const bare = stripScheme(feedUrl);

  return [
    `pktc://subscribe/${bare}`, // Pocket Casts
    `antennapod-subscribe://${bare}`, // AntennaPod
    `podcastaddict://${bare}`, // Podcast Addict
  ];
};

/**
 * Label for the button. It names the app the tap actually opens, because "Åbn i
 * app" told the listener nothing about where they were being sent.
 *
 * iOS names Apple Podcasts, which is the only app it ever opens. Android does
 * not name one: `androidSubscribeUrls` tries Pocket Casts, then AntennaPod,
 * then Podcast Addict, then the share sheet, so whichever app is named would be
 * wrong for everyone who uses one of the others. "din podcast-app" is true on
 * every Android phone and still tells the listener where the tap leads, which
 * the old "Åbn i app" did not.
 */
export const openInPodcastAppLabel = Platform.OS === "ios" ? "Åbn i Apple Podcasts" : "Åbn i din podcast-app";

/**
 * Opens `feedUrl` in whatever podcast app the listener uses. Never throws: a
 * device with no handler falls back to the share sheet, and a refusal there is
 * the listener dismissing it, not an error worth surfacing.
 */
export const openInPodcastApp = async (feedUrl: string) => {
  const candidates = Platform.OS === "ios" ? [`podcast://${stripScheme(feedUrl)}`] : androidSubscribeUrls(feedUrl);

  for (const candidate of candidates) {
    try {
      await Linking.openURL(candidate);
      return;
    } catch {
      /* That app is not installed (or the scheme is wrong) — try the next. */
    }
  }

  try {
    await Share.share({ message: feedUrl, url: feedUrl });
  } catch {
    /* Dismissed, or nothing can handle it. Nothing useful to say. */
  }
};
