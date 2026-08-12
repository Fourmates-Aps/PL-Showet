import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/supabase/client";

/**
 * Admin-set cover images for the podcast browse tiles (the four shows). Returns
 * a { categoryKey: imageUrl } map. Errors (e.g. the table not yet created on a
 * given environment) resolve to an empty map so the tiles fall back to the
 * first episode's artwork.
 */
export const getPodcastCategoryCovers = async (): Promise<Record<string, string>> => {
  try {
    const { data, error } = await supabase.from("podcast_category_covers").select("category, image");
    if (error || !data) return {};

    const map: Record<string, string> = {};
    for (const row of data) {
      if (row.category && row.image) map[row.category] = row.image;
    }
    return map;
  } catch {
    return {};
  }
};

export const usePodcastCategoryCovers = () =>
  useQuery({
    queryKey: ["podcast_category_covers"],
    queryFn: getPodcastCategoryCovers,
    staleTime: 5 * 60 * 1000,
  });
