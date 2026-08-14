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

/**
 * Per-club background images for the Rejser (travel) trip cards, set by admins.
 * Separate from {@link getClubBackgrounds} — the trip-card header is a wide banner,
 * so it uses differently-cropped art. Returns a { clubCode: imageUrl } map; errors
 * (e.g. the table not yet created) resolve to an empty map so cards fall back to
 * the team-tinted gradient.
 */
export const getTravelClubBackgrounds = async (): Promise<Record<string, string>> => {
  try {
    // Cast to any until `pnpm types` regenerates the Database types with this table.
    const { data, error } = await (supabase as any).from("travel_club_backgrounds").select("club, image");
    if (error || !data) return {};

    const map: Record<string, string> = {};
    for (const row of data as { club: string | null; image: string | null }[]) {
      if (row.club && row.image) map[row.club] = row.image;
    }
    return map;
  } catch {
    return {};
  }
};

export const useTravelClubBackgrounds = () =>
  useQuery({
    queryKey: ["travel_club_backgrounds"],
    queryFn: getTravelClubBackgrounds,
    staleTime: 5 * 60 * 1000,
  });
