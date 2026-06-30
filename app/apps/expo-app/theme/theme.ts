import { color } from "./color";
import { dimension } from "./dimension";
import { spacing } from "./spacing";
import { ThemeVariant } from "./types";
import { font } from "./font";
import { shadow } from "./shadow";
import { motion } from "./motion";

const lightTheme = {
  color: color.light,
  font,
  dimension,
  spacing,
  shadow,
  motion,

  // functions, external imports, etc.
  // gap: (v: number) => v * 8,
};

const darkTheme: ThemeVariant<typeof lightTheme> = {
  ...lightTheme,
  color: color.dark,
};

export const theme = {
  light: lightTheme,
  dark: darkTheme,
};

// export type Breakpoints = typeof breakpoints;
export type Theme = typeof theme;
