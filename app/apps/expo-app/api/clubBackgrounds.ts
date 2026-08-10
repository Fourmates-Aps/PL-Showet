import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/supabase/client";

/**
 * Per-club background images for the digital membership card, set by admins.
 * Returns a { clubCode: imageUrl } map. Errors (e.g. the table not yet created
 * on a given environment) resolve to an empty map so the card falls back to its
 * team-tinted gradient.
 */
export const getClubBackgrounds = async (): Promise<Record<string, string>> => {
  try {
    const { data, error } = await supabase.from("club_backgrounds").select("club, image");
    if (error || !data) return {};

    const map: Record<string, string> = {};
    for (const row of data) {
      if (row.club && row.image) map[row.club] = row.image;
    }
    return map;
  } catch {
    return {};
  }
};

export const useClubBackgrounds = () =>
  useQuery({
    queryKey: ["club_backgrounds"],
    queryFn: getClubBackgrounds,
    staleTime: 5 * 60 * 1000,
  });
