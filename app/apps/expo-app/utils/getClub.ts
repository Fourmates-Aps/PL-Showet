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

export const getClub = (shortName: ClubName | string | null): Club => {
  if (!shortName) return fallbackClub();
  return clubs[shortName as ClubName] ?? fallbackClub(shortName);
};
