import { background } from "@/theme/color/background";
import { core } from "@/theme/color/core";
import { foreground } from "@/theme/color/foreground";
import { font } from "@/theme/font";
import { ScreenProps } from "expo-router";

export const defaultTheme: ReactNavigation.Theme = {
  dark: false,
  colors: {
    primary: foreground.light.primary,
    background: background.light.primary,
    card: background.light.primary,
    text: foreground.light.primary,
    border: foreground.light.primary,
    notification: foreground.light.primary,
  },
  fonts: {
    regular: {
      fontFamily: font.family.Lato,
      fontWeight: "400",
    },
    medium: {
      fontFamily: font.family.Lato,
      fontWeight: "500",
    },
    bold: {
      fontFamily: font.family.Lato,
      fontWeight: "700",
    },
    heavy: {
      fontFamily: font.family.Lato,
      fontWeight: "800",
    },
  },
};

export const headerPrimary: ScreenProps["options"] = {
  headerShown: true,
  headerShadowVisible: false,
};
