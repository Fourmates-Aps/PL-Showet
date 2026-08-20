import { getCachedClub } from "@/utils/clubCache";
import { Club, clubs, ClubName } from "@/types/club";

/**
 * Neutral placeholder used when a code is missing (empty fixture) or not in the
 * `clubs` map — e.g. fixtures data referencing a club the app doesn't ship yet.
 * Returning a valid Club keeps the fixtures UI from crashing on unknown codes.
 */
const fallbackClub = (shortName?: string | null): Club => ({
  name: shortName || "Intet hold",
  longName: shortName || "Intet hold",
  logo: require("@/assets/images/clubs/wol.png"),
  id: 0,
  databaseId: "XXXXXXX",
  colors: {
    backgroundOpacity: 0.25,
    background: ["#888", "#aaa"],
    foreground: "#ffffff",
  },
});

// The fixtures feed uses an alternate tri-code for some clubs than the key they
// live under in the `clubs` map. Coventry ships as "CVC" in the feed but is
// keyed "COV" — without this alias it misses the map and falls back to the grey
// placeholder instead of its cyan/navy colours. The chip still shows the raw
// feed code ("CVC"); only the colour lookup is normalised.
const CLUB_ALIASES: Record<string, ClubName> = {
  CVC: "COV",
};

/**
 * Colours and names for a club code.
 *
 * Three sources, in order: the admin-managed database list (once `useClubs` has
 * loaded it), the map bundled with this build, and finally a grey placeholder.
 * Staying synchronous is the point — this is called while rendering fixture
 * rows and league tables, and none of those should have to wait on a request.
 */
export const getClub = (shortName: ClubName | string | null): Club => {
  if (!shortName) return fallbackClub();
  const key = (CLUB_ALIASES[shortName] ?? shortName) as ClubName;
  return getCachedClub(key) ?? clubs[key] ?? fallbackClub(shortName);
};
