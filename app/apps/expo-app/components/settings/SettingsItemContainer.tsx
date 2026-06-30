import { ReactNode } from "react";
import { View } from "react-native";
import { StyleSheet } from "react-native-unistyles";

interface SettingsItemContainerProps {
  children: ReactNode;
}

export function SettingsItemContainer({ children }: SettingsItemContainerProps) {
  return <View style={styles.container}>{children}</View>;
}

const styles = StyleSheet.create((theme) => ({
  container: {
    width: "100%",
    backgroundColor: theme.color.background.secondary,
    boxShadow: theme.shadow.input,
    borderRadius: theme.dimension.borderRadius.medium,
    overflow: "hidden",
    gap: 1,
    marginBottom: theme.spacing.section.separator,
  },
}));
