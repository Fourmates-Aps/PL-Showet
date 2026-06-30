import { core } from "@/theme/color/core";
import { Angle } from "@/theme/dimension/angle";
import { tan } from "@/utils/trigonometry";
import type { PropsWithChildren } from "react";
import { StyleSheet } from "react-native-unistyles";
import { Screen } from "./Screen";

type Props = PropsWithChildren<{
  image: string;
  title?: string;
  height?: number;
  bare?: boolean;
  fullscreen?: boolean;
}>;

export function ParallaxScrollView({ children }: Props) {
  return <Screen contentContainerStyle={styles.content}>{children}</Screen>;
}

const styles = StyleSheet.create((theme) => ({
  content: {
    paddingTop: theme.spacing.core[200],
  },
  close: (fullscreen: boolean) => ({
    position: "absolute",
    top: theme.spacing.page.horizontal + (fullscreen ? theme.spacing.navigation.safeAreaInset : 0),
    right: theme.spacing.page.horizontal,
    zIndex: 10,
  }),
  closeIcon: {
    color: core["neutral-100"],
  },
}));
