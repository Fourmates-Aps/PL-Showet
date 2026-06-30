import { Club, clubs, ClubName } from "@/types/club";

export const getClub = (shortName: ClubName | null): Club => {
  if (!shortName) {
    return {
      name: "Intet hold",
      longName: "Intet hold",
      logo: require("@/assets/images/clubs/wol.png"),
      id: 0,
      databaseId: "XXXXXXX",
      colors: {
        backgroundOpacity: 0.25,
        background: ["#888", "#aaa"],
        foreground: "#ffffff",
      },
    };
  }

  return clubs[shortName];
};