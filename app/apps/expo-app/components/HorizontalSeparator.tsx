import { Text } from "@/components/text/Text";
import { ForegroundColor } from "@/theme/color/foreground";
import { StyleProp, TextStyle } from "react-native";
import { StyleSheet } from "react-native-unistyles";

interface HorizontalSeparatorProps {
  style?: StyleProp<TextStyle>;
  color?: ForegroundColor;
}

export const HorizontalSeparator = ({ style, color }: HorizontalSeparatorProps) => {
  return (
    <Text color={color} style={[styles.separator, style]}>
      ·
    </Text>
  );
};

const styles = StyleSheet.create((theme) => ({
  separator: {
    marginHorizontal: theme.spacing.core[25],
    opacity: 0.5,
  },
}));
