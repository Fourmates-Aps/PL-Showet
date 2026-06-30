import { dimension } from "@/theme/dimension";
import { Angle } from "@/theme/dimension/angle";
import { PropsWithChildren } from "react";
import { View, ViewStyle, StyleProp } from "react-native";
import { StyleSheet } from "react-native-unistyles";

interface BackgroundHighlightProps {
  style?: StyleProp<ViewStyle>;
  angle?: Angle;
  height?: number;
}

export const BackgroundHighlight = ({
  style,
  angle,
  height = dimension.page.width * 0.75,
  children,
}: PropsWithChildren<BackgroundHighlightProps>) => {
  return (
    <View style={[styles.container, style]}>
      <View style={[styles.background(angle), { height }]} />
      {children}
    </View>
  );
};

const styles = StyleSheet.create((theme) => ({
  container: {
    width: theme.dimension.page.width,
    overflowX: "hidden",
    paddingTop: theme.spacing.page.top * 2,
    marginBottom: theme.spacing.section.separator,
    marginTop: -theme.spacing.page.top,
  },
  background: (angle: BackgroundHighlightProps["angle"] = "s") => ({
    width: theme.dimension.page.width,
    backgroundColor: theme.color.background.inverse,
    position: "absolute",
    zIndex: -1,
    left: 0,
    top: 0,
    transform: [
      {
        skewY: `-${theme.dimension.angle[angle]}deg`,
      },
    ],
  }),
}));
