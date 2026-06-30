import { StyleSheet } from "react-native-unistyles";
import { theme, Theme } from "./theme/theme";
import { breakpoints } from "./theme/breakpoints";
type Breakpoints = typeof breakpoints;

declare module "react-native-unistyles" {
  export interface UnistylesThemes extends Theme {}
  export interface UnistylesBreakpoints extends Breakpoints {}
}

StyleSheet.configure({
  themes: theme,
  // breakpoints,
  // settings: {
  //   adaptiveThemes: true,
  // },
  settings: {
    initialTheme: () => "light",
  },
  breakpoints,
});
