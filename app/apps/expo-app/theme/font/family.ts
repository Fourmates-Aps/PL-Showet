export const family = {
  Gobold: "Gobold",
  Lato: "Lato",
  LatoBold: "LatoBold",
  LatoBlack: "LatoBlack",
};

export const imports = {
  Gobold: require("../../assets/fonts/Gobold-Regular.ttf"),
  GoboldBold: require("../../assets/fonts/Gobold-Bold.ttf"),
  Lato: require("../../assets/fonts/Lato-Regular.ttf"),
  LatoBold: require("../../assets/fonts/Lato-Bold.ttf"),
  LatoBlack: require("../../assets/fonts/Lato-Black.ttf"),
  LatoBlackItalic: require("../../assets/fonts/Lato-BlackItalic.ttf"),
};

export type FontFamily = keyof typeof family;
