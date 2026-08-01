import { Anton_400Regular } from "@expo-google-fonts/anton";
import { Inter_400Regular, Inter_500Medium, Inter_600SemiBold, Inter_700Bold } from "@expo-google-fonts/inter";

export const family = {
  Gobold: "Gobold",
  Lato: "Lato",
  LatoBold: "LatoBold",
  LatoBlack: "LatoBlack",
  // Modern landing typography (loaded app-wide so it can roll out beyond the landing later).
  Anton: "Anton",
  Inter: "Inter",
  InterMedium: "InterMedium",
  InterSemiBold: "InterSemiBold",
  InterBold: "InterBold",
};

/**
 * Semantic landing type tokens. The web landing/marketing surface uses a modern
 * Anton (display) + Inter (body) pairing. Kept as named roles so the same tokens
 * can later be adopted across the native app from one place.
 */
export const landingFont = {
  display: family.Anton,
  body: family.Inter,
  bodyMedium: family.InterMedium,
  bodySemiBold: family.InterSemiBold,
  bodyBold: family.InterBold,
} as const;

export const imports = {
  Gobold: require("../../assets/fonts/Gobold-Regular.ttf"),
  GoboldBold: require("../../assets/fonts/Gobold-Bold.ttf"),
  Lato: require("../../assets/fonts/Lato-Regular.ttf"),
  LatoBold: require("../../assets/fonts/Lato-Bold.ttf"),
  LatoBlack: require("../../assets/fonts/Lato-Black.ttf"),
  LatoBlackItalic: require("../../assets/fonts/Lato-BlackItalic.ttf"),
  Anton: Anton_400Regular,
  Inter: Inter_400Regular,
  InterMedium: Inter_500Medium,
  InterSemiBold: Inter_600SemiBold,
  InterBold: Inter_700Bold,
};

export type FontFamily = keyof typeof family;
