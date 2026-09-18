import { Platform, Share } from "react-native";
import { Linking } from "react-native";

/**
 * Hands a single episode to the listener's podcast app.
 *
 * Podcast apps subscribe to feeds, never to individual episodes, so "open this
 * episode elsewhere" is really "hand over a feed containing only this episode".
 * The `podcast-feed` edge function renders exactly that from `?episode=<id>`,
 * titled after the episode so it is recognisable in a library rather than being
 * the seventieth thing called "PL Showet".
 *
 * The two platforms differ because their capabilities do:
 *
 *  • iOS has the `podcast://` scheme, which opens Apple Podcasts with "Follow a
 *    Show by URL" already filled in — one tap.
 *  • Android has no equivalent. Podcast apps there all accept a pasted feed URL
 *    (verified in Pocket Casts) but register no common scheme, so the honest
 *    move is the system share sheet, which offers Copy alongside any app that
 *    handles links. `Share` is part of React Native, so this needs no native
 *    dependency and no rebuild beyond the usual.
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
const asPodcastScheme = (url: string) => `podcast://${url.replace(/^https?:\/\//, "")}`;

/** Label for the button, since "Apple Podcasts" means nothing on Android. */
export const openInPodcastAppLabel = Platform.OS === "ios" ? "Åbn i Apple Podcasts" : "Åbn i podcast-app";

/**
 * Opens `feedUrl` in whatever podcast app the listener uses. Never throws: a
 * device with no handler falls back to the share sheet, and a refusal there is
 * the listener dismissing it, not an error worth surfacing.
 */
export const openInPodcastApp = async (feedUrl: string) => {
  if (Platform.OS === "ios") {
    try {
      await Linking.openURL(asPodcastScheme(feedUrl));
      return;
    } catch {
      /* No Apple Podcasts (it can be deleted) — fall through to sharing. */
    }
  }

  try {
    await Share.share({ message: feedUrl, url: feedUrl });
  } catch {
    /* Dismissed, or nothing can handle it. Nothing useful to say. */
  }
};
