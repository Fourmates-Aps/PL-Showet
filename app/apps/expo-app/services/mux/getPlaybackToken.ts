import { supabase } from "@/supabase/client";

type Kind = "audio" | "video";

const cache = new Map<string, { token: string; exp: number }>();

/**
 * Fetches a short-lived Mux playback JWT for signed (premium) content from the
 * `mux-token` edge function. The user's Supabase session is attached automatically
 * by `functions.invoke`; the function verifies the JWT + server-side entitlement.
 * Returns null when unauthenticated or not entitled (403).
 */
export const getPlaybackToken = async (contentId: number, kind: Kind): Promise<string | null> => {
  const key = `${contentId}:${kind}`;
  const now = Math.floor(Date.now() / 1000);

  const cached = cache.get(key);
  if (cached && cached.exp > now + 30) return cached.token;

  const { data, error } = await supabase.functions.invoke<{ token: string; exp: number }>("mux-token", {
    body: { contentId, kind },
  });

  if (error || !data?.token) return null;

  cache.set(key, { token: data.token, exp: data.exp });
  return data.token;
};
