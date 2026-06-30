import { ActivityIndicator } from "react-native";
import { withUnistyles } from "react-native-unistyles";

export const LoadingPrimaryLarge = withUnistyles(ActivityIndicator, (theme) => ({
  color: theme.color.foreground.primary,
  size: "large",
}));

export const LoadingPrimarySmall = withUnistyles(ActivityIndicator, (theme) => ({
  color: theme.color.foreground.primary,
  size: "small",
}));

export const LoadingOnTertiarySmall = withUnistyles(ActivityIndicator, (theme) => ({
  color: theme.color.foreground.onTertiary,
  size: "small",
}));
