import { NumberProp } from "react-native-svg";
import * as colors from "../theme/color/core";
import { LinearGradientProps } from "expo-linear-gradient";
import { ImageSourcePropType } from "react-native";
import { Enums } from "auth/supabase/database.types";

type ClubColor = {
  backgroundOpacity?: NumberProp;
  stops?: LinearGradientProps["locations"];

  /** From dark to light */
  background: LinearGradientProps["colors"];
  foreground: string;

  submission?: string;
};

export type ClubName = Enums<"Club">;

export type Club = {
  name: string;
  longName: string;
  id: number;
  databaseId: string;
  colors: ClubColor;
  logo: ImageSourcePropType;
};

export const clubs: Record<ClubName, Club> = {
  "ARS": {
    name: "Arsenal",
    longName: "Arsenal",
    logo: require("@/assets/images/clubs/ars.png"),
    id: 19,
    databaseId: "df0b6a918ab3",
    colors: {
      backgroundOpacity: 0.3,
      background: ["#EF0107", "#ED5055"],
      stops: [0, 1],
      foreground: colors.core["neutral-100"],
      submission: "#a70106"
    },
  },
  "AVL": {
    name: "Aston Villa",
    longName: "Aston Villa",
    logo: require("@/assets/images/clubs/avl.png"),
    id: 15,
    databaseId: "f353cd814984",
    colors: {
      // stops: [0.2, 0.4, 0.6, 0.75, 0.9, 1],
      // background: ["#980B4B", "#9B3881", "#9758AD", "#8D78CD", "#8297E0", "#7DB4E8"],
      backgroundOpacity: 0.275,
      background: ["#94C1EB", "#B0D1EE"],
      stops: [0, 1],
      foreground: "#670e36",
      submission: "#5f96c8"
    },
  },
  "BOU": {
    name: "Bournemouth",
    longName: "Bournemouth",
    logo: require("@/assets/images/clubs/bou.png"),
    id: 52,
    databaseId: "3a5a0c97dac2",
    colors: {
      backgroundOpacity: 0.2,
      background: ["#420506", "#C20F12"],
      stops: [0.1, 1],
      foreground: colors.core["neutral-100"],
      submission: "#420506ee"
    },
  },
  "BRE": {
    name: "Brentford",
    longName: "Brentford",
    logo: require("@/assets/images/clubs/bre.png"),
    id: 236,
    databaseId: "78cf2043be96",
    colors: {
      backgroundOpacity: 0.175,
      background: ["#C10B11", "#F54D52"],
      foreground: colors.core["neutral-100"],
      submission: "#88070b",
    },
  },
  "BHA": {
    name: "Brighton",
    longName: "Brighton & Hove Albion",
    logo: require("@/assets/images/clubs/bha.png"),
    id: 78,
    databaseId: "5ca9b8f7ca77",
    colors: {
      backgroundOpacity: 0.4,
      // background: ["#FFFFFF", "#FFF7DA", "#FFEFB5", "#FFE78F", "#FFDF68", "#FFD738"],
      // background: ["#FFD738", "#FFDF68", "#FFE78F", "#FFEFB5", "#FFF7DA", "#FFFFFF"],
      background: ["#B8D9FF", "#BFDBFC", "#C5DDF9", "#CBDFF5", "#D1E0F2", "#D7E2EF"],
      foreground: "#0052AD",
      submission: "#90b5df",
    },
  },
  "BUR": {
    name: "Burnley",
    longName: "Burnley",
    logo: require("@/assets/images/clubs/bur.png"),
    id: 27,
    databaseId: "d62403480321",
    colors: {
      backgroundOpacity: 0.175,
      stops: [0, 1],
      background: ["#6C1D45", "#BB1166"],
      foreground: "#D0EEF9",
    },
  },
  "CHE": {
    name: "Chelsea",
    longName: "Chelsea",
    logo: require("@/assets/images/clubs/che.png"),
    id: 18,
    databaseId: "57607a088495",
    colors: {
      backgroundOpacity: 0.1,
      background: ["#064691", "#0858B6"],
      stops: [0, 1],
      foreground: colors.core["neutral-100"],
    },
  },
  "CRY": {
    name: "Crystal Palace",
    longName: "Crystal Palace",
    logo: require("@/assets/images/clubs/cry.webp"),
    id: 51,
    databaseId: "5b2677c8ca22",
    colors: {
      backgroundOpacity: 0.075,
      background: ["#C4122E", "#AF1963", "#922885", "#703497", "#4B3D9B", "#1B458F"],
      foreground: colors.core["neutral-100"],
    },
  },
  "EVE": {
    name: "Everton",
    longName: "Everton",
    logo: require("@/assets/images/clubs/eve.png"),
    id: 13,
    databaseId: "6a28b5ef699c",
    colors: {
      backgroundOpacity: 0.12,
      background: ["#003399", "#0050EF"],
      stops: [0, 1],
      foreground: colors.core["neutral-100"],
    },
  },
  "FUL": {
    name: "Fulham",
    longName: "Fulham",
    logo: require("@/assets/images/clubs/ful.png"),
    id: 11,
    databaseId: "64c0b894658c",
    colors: {
      backgroundOpacity: 1,
      background: ["#C7C7C7", "#FCFCFC"],
      stops: [0, 1],
      foreground: "#241F20",
      submission: "#ada8ad",
    },
  },
  "IPS": {
    name: "Ipswich",
    longName: "Ipswich Town",
    logo: require("@/assets/images/clubs/ips.png"),
    id: 116,
    databaseId: "0a38b8ca350f",
    colors: {
      backgroundOpacity: 0.12,
      background: ["#003399", "#0050EF"],
      stops: [0, 1],
      foreground: colors.core["neutral-100"],
    },
  },
  "LEE": {
    name: "Leeds",
    longName: "Leeds United",
    logo: require("@/assets/images/clubs/lee.png"),
    id: 71,
    databaseId: "5h89a1bv312l",
    colors: {
      backgroundOpacity: 0.95,
      // background: ["#FCDF69", "#FFE589", "#FFECA7", "#FFF2C4", "#FFF8E2", "#FFFFFF"],
      background: ["#E2E9F3", "#ECEEF1"],
      stops: [0, 1],
      foreground: "#1D428A",
      submission: "#aab2ca",
    },
  },
  "LEI": {
    name: "Leicester",
    longName: "Leicester City",
    logo: require("@/assets/images/clubs/lei.png"),
    id: 42,
    databaseId: "1c6c99f24ea6",
    colors: {
      backgroundOpacity: 0.12,
      background: ["#003399", "#0050EF"],
      stops: [0, 1],
      foreground: colors.core["neutral-100"],
    },
  },
  "LIV": {
    name: "Liverpool",
    longName: "Liverpool",
    logo: require("@/assets/images/clubs/liv.png"),
    id: 8,
    databaseId: "eef78964ad70",
    colors: {
      backgroundOpacity: 0.4,
      background: ["#C20000", "#C80202", "#CE0505", "#D40707", "#DA0A0A", "#DF0D0D"],
      foreground: colors.core["neutral-100"],
      submission: "#6b0000"
    },
  },
  "LUT": {
    name: "Luton",
    longName: "Luton Town",
    logo: require("@/assets/images/clubs/lut.png"),
    id: 115,
    databaseId: "056e272ca3a8",
    colors: {
      backgroundOpacity: 1,
      background: ["#C7CAD6", "#D2D4DE", "#DDDFE6", "#E8EAEE", "#F4F4F7", "#FFFFFF"],
      foreground: "#132257",
    },
  },
  "MCI": {
    name: "Man City",
    longName: "Manchester City",
    logo: require("@/assets/images/clubs/mci.webp"),
    id: 9,
    databaseId: "9c9954a9f8d1",
    colors: {
      backgroundOpacity: 0.35,
      background: ["#6CABDD", "#79B3E3", "#85BCE8", "#91C4EE", "#9DCDF3", "#A9D5F9"],
      foreground: colors.core["neutral-100"],
      submission: "#2e7fc2",
    },
  },
  "MUN": {
    name: "Man United",
    longName: "Manchester United",
    logo: require("@/assets/images/clubs/mun.webp"),
    id: 14,
    databaseId: "fdd303697e75",
    colors: {
      backgroundOpacity: 0.2,
      // background: ["#BA0D0D", "#AB0D0E", "#9C0E0F", "#8E0E0F", "#7F0E0F", "#710E0E"],
      background: ["#760505", "#B50303"],
      stops: [0, 1],
      foreground: colors.core["neutral-100"],
      submission: "#530303",
    },
  },
  "NEW": {
    name: "Newcastle",
    longName: "Newcastle United",
    logo: require("@/assets/images/clubs/new.png"),
    id: 20,
    databaseId: "1d1f5b4d29be",
    colors: {
      backgroundOpacity: 0.15,
      background: ["#212121", "#B0B0B0"],
      stops: [0.1, 1],
      foreground: colors.core["neutral-100"],
    },
  },
  "NFO": {
    name: "Nottingham Forest",
    longName: "Nottingham Forest",
    logo: require("@/assets/images/clubs/nfo.png"),
    id: 63,
    databaseId: "37fe48abadd1",
    colors: {
      backgroundOpacity: 0.25,
      background: ["#ED0105", "#FE060A"],
      foreground: colors.core["neutral-100"],
      submission: "#7e0103",
    },
  },
  "SHU": {
    name: "Sheffield United",
    longName: "Sheffield United",
    logo: require("@/assets/images/clubs/shu.png"),
    id: 21,
    databaseId: "d42bed641957",
    colors: {
      backgroundOpacity: 1,
      background: ["#C7CAD6", "#D2D4DE", "#DDDFE6", "#E8EAEE", "#F4F4F7", "#FFFFFF"],
      foreground: "#132257",
    },
  },
  "SOU": {
    name: "Southampton",
    longName: "Southampton",
    logo: require("@/assets/images/clubs/sou.png"),
    id: 65,
    databaseId: "ceaa63c53782",
    colors: {
      backgroundOpacity: 0.15,
      background: ["#D71920", "#E02D30", "#E83D3F", "#F04B4E", "#F8595C", "#FF666B"],
      foreground: colors.core["neutral-100"],
    },
  },
  "STO": {
    name: "Stoke",
    longName: "Stoke City",
    logo: require("@/assets/images/clubs/sto.png"),
    id: 26,
    databaseId: "XXXXXXX",
    colors: {
      backgroundOpacity: 0.12,
      background: ["#003399", "#0050EF"],
      stops: [0, 1],
      foreground: colors.core["neutral-100"],
    },
  },
  "SUN": {
    name: "Sunderland",
    longName: "Sunderland",
    logo: require("@/assets/images/clubs/sun.png"),
    id: 3,
    databaseId: "8x12u5rc641h",
    colors: {
      backgroundOpacity: 0.2,
      background: ["#EB172B", "#EF2F42", "#F24859", "#F66171", "#F97B89", "#FD96A2"],
      foreground: colors.core["neutral-100"],
      submission: "#990514",
    },
  },
  "TOT": {
    name: "Spurs",
    longName: "Tottenham Hotspur",
    logo: require("@/assets/images/clubs/tot.png"),
    id: 6,
    databaseId: "761b2e9a4266",
    colors: {
      backgroundOpacity: 1,
      background: ["#C7CAD6", "#FCFCFE"],
      stops: [0, 1],
      foreground: "#132257",
      submission: "#a1a9c4",
    },
  },
  "WAT": {
    name: "Watford",
    longName: "Watford",
    logo: require("@/assets/images/clubs/wat.png"),
    id: 25,
    databaseId: "XXXXXXX",
    colors: {
      backgroundOpacity: 0.12,
      background: ["#003399", "#0050EF"],
      stops: [0, 1],
      foreground: colors.core["neutral-100"],
    },
  },
  "WHU": {
    name: "West Ham",
    longName: "West Ham United",
    logo: require("@/assets/images/clubs/whu.png"),
    id: 1,
    databaseId: "c8fb11191ddf",
    colors: {
      backgroundOpacity: 0.15,
      background: ["#920232", "#B0174A"],
      stops: [0, 1],
      foreground: "#BAE6F6",
      submission: "#55011d",
    },
  },
  "WOL": {
    name: "Wolves",
    longName: "Wolverhampton Wanderers",
    logo: require("@/assets/images/clubs/wol.png"),
    id: 29,
    databaseId: "9c137d626980",
    colors: {
      backgroundOpacity: 0.25,
      background: ["#E3A302", "#ECA902", "#F4AF02", "#FDB402", "#FDB70A", "#FDB913"],
      foreground: "#231F20",
      submission: "#ad7c00",
    },
  },
  // COV/HUL use placeholder badges (app icon) + best-effort brand colours until
  // real club assets are added. They exist in the DB `Club` enum, so the
  // `Record<ClubName, Club>` type requires them here.
  "COV": {
    name: "Coventry",
    longName: "Coventry City",
    logo: require("@/assets/images/icon.png"),
    id: 24,
    databaseId: "XXXXXXX",
    colors: {
      backgroundOpacity: 0.3,
      background: ["#3BA0DB", "#6FBCE8"],
      stops: [0, 1],
      foreground: colors.core["neutral-100"],
      submission: "#1f6f9e",
    },
  },
  "HUL": {
    name: "Hull",
    longName: "Hull City",
    logo: require("@/assets/images/icon.png"),
    id: 88,
    databaseId: "XXXXXXX",
    colors: {
      backgroundOpacity: 0.3,
      background: ["#F5A216", "#F7B547"],
      stops: [0, 1],
      foreground: "#000000",
      submission: "#b9770a",
    },
  },
} as const;

