/* eslint-disable-next-line no-restricted-imports -- `@/auth` covers sessions, not
   `functions.invoke`; this is the same escape hatch `supabase/auth/getSession.ts`
   uses for the one call it needs. */
import { supabase } from "@/supabase/client";
import { getSession } from "@/auth";
import { track } from "@/tracking";

/**
 * Fetches the signed-in member's private podcast feed URL from the
 * `member-feed-link` edge function, creating their key on first ask.
 *
 * The URL contains a bearer key — whoever holds it is served that member's
 * feed — so it is never persisted here. It lives in memory for the session and
 * is re-fetched after a restart, which costs one request and removes any chance
 * of it outliving the session on disk.
 *
 * The cache is keyed by user id rather than cleared on sign-out. Sign-out is
 * easy to miss a path into; comparing the id at call time means a second user on
 * the same device can never be handed the first user's credential, whatever
 * route they took to get there.
 */

let cached: { userId: string; url: string } | null = null;

export const getMemberFeedUrl = async ({ rotate = false } = {}): Promise<string | null> => {
  const {
    data: { session },
  } = await getSession();

  const userId = session?.user?.id;
  /* Not signed in: there is no member feed to hand out, and asking would 401. */
  if (!userId) return null;

  if (!rotate && cached?.userId === userId) return cached.url;

  const { data, error } = await supabase.functions.invoke<{ url: string }>("member-feed-link", {
    body: { rotate },
  });

  if (error || !data?.url) {
    /* The caller falls back to the public feed where it can, so this failure is
       otherwise invisible — and for a premium episode there is no fallback at
       all, which makes the rate worth watching. */
    track("MEMBER_FEED_LINK_FAILED", { rotate, reason: error?.message ?? "no url in response" });
    return null;
  }

  cached = { userId, url: data.url };
  return data.url;
};
