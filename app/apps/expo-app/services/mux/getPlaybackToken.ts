import { supabase } from "@/supabase/client";
import { track } from "@/tracking";

type Kind = "audio" | "video";

const cache = new Map<string, { token: string; exp: number }>();

/**
 * Fetches a Mux playback JWT for signed (premium) content from the `mux-token`
 * edge function. The user's Supabase session is attached automatically by
 * `functions.invoke`; the function verifies the JWT + server-side entitlement.
 * Returns null when unauthenticated or not entitled (403).
 *
 * Only ask for a token when the viewer is actually entitled. A signed-out
 * visitor is refused (403), and counting those as failures would bury the
 * metric that says whether revoking public playback ids is safe.
 *
 * Pass `force` after a playback error to bypass the cache: the cached token may
 * have expired mid-episode, and a fresh one is what makes retrying worthwhile.
 */
export const getPlaybackToken = async (contentId: number, kind: Kind, { force = false } = {}): Promise<string | null> => {
  const key = `${contentId}:${kind}`;
  const now = Math.floor(Date.now() / 1000);

  if (force) cache.delete(key);

  const cached = cache.get(key);
  if (cached && cached.exp > now + 30) return cached.token;

  const { data, error } = await supabase.functions.invoke<{ token: string; exp: number }>("mux-token", {
    body: { contentId, kind },
  });

  if (error || !data?.token) {
    /* This used to fail in total silence: the caller fell back to the episode's
       public stream and the viewer never noticed. That fallback disappears when
       a premium episode's public playback id is revoked, so every failure has to
       be countable BEFORE then — an unexplained rate here is a reason not to
       revoke yet. */
    track("PLAYBACK_TOKEN_FAILED", { contentId, kind, reason: error?.message ?? "no token in response" });
    return null;
  }

  cache.set(key, { token: data.token, exp: data.exp });
  return data.token;
};
