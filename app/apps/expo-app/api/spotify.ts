import { supabase } from "@/supabase/client";
import { useMutation, useQuery } from "@tanstack/react-query";
import { useUserProfileId } from "./profile";

/** Whether the current user has linked their Spotify account (bookkeeping row). */
export const useSpotifyLink = () => {
  const userId = useUserProfileId();
  return useQuery({
    queryKey: ["spotify_link", userId],
    enabled: !!userId,
    queryFn: async (): Promise<boolean> => {
      // spotify_links isn't in the generated types yet — cast to reach it.
      const { data } = await (supabase as any).from("spotify_links").select("user_id").eq("user_id", userId).maybeSingle();
      return !!data;
    },
  });
};

/**
 * Kick off Spotify account linking: the edge function verifies the session and
 * returns the Spotify authorize URL, which the caller navigates the browser to.
 */
export const useStartSpotifyLink = () =>
  useMutation({
    mutationFn: async (): Promise<{ authorizeUrl: string | null; reason?: string }> => {
      const { data, error } = await supabase.functions.invoke<{ authorizeUrl?: string; reason?: string; error?: string }>(
        "spotify-link-start",
        { body: {} },
      );
      if (error) throw error;
      return { authorizeUrl: data?.authorizeUrl ?? null, reason: data?.reason };
    },
  });
