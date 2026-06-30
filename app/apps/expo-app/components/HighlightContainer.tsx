import { BackgroundColor } from "@/theme/color/background";
import { dimension } from "@/theme/dimension";
import { Angle, angle as getAngle } from "@/theme/dimension/angle";
import { core, Spacing } from "@/theme/spacing/core";
import { tan } from "@/utils/trigonometry";
import { StyleProp, View, ViewStyle } from "react-native";
import { StyleSheet } from "react-native-unistyles";

interface HighlightContainerProps {
  style?: StyleProp<ViewStyle>;
  backgroundColor?: BackgroundColor;
  children?: React.ReactNode;
  spacing?: Spacing;
}

export const HighlightContainer = ({ style, backgroundColor = "secondary", children, spacing = 600 }: HighlightContainerProps) => {
  return (
    <View style={[styles.container, { marginTop: -core[spacing] }]}>
      <Triangle angle="xs" backgroundColor={backgroundColor} />
      <View style={[styles.content(backgroundColor), { paddingTop: core[spacing] }, style]}>{children}</View>
    </View>
  );
};

const styles = StyleSheet.create((theme) => ({
  container: {
    position: "relative",
    zIndex: -1,
  },
  content: (backgroundColor: BackgroundColor) => ({
    backgroundColor: theme.color.background[backgroundColor],
  }),
  triangleContainer: {
    overflow: "hidden",
  },
  triangle: ({ backgroundColor, angle }: TriangleProps) => ({
    backgroundColor: theme.color.background[backgroundColor],
    transformOrigin: "100% 0%",
    transform: [{ rotate: `-${getAngle[angle]}deg` }],
  }),
}));

type TriangleProps = {
  angle: Angle;
  backgroundColor: BackgroundColor;
};

export const Triangle = ({ backgroundColor, angle }: TriangleProps) => {
  const width = dimension.page.width;
  const height = tan(getAngle[angle]) * width;

  return (
    <View style={styles.triangleContainer}>
      <View style={[styles.triangle({ backgroundColor, angle }), { width, height }]} />
    </View>
  );
};
