import { UnistylesRuntime } from "react-native-unistyles";
import * as spacing from "./core";

const safeAreaInset = UnistylesRuntime.insets;

export const page = {
  insets: safeAreaInset,
  top: spacing.core[50],
  horizontal: spacing.core[100],
  bottom: safeAreaInset.bottom,
};
