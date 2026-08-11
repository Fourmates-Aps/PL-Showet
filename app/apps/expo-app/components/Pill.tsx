import { View, ViewStyle, StyleProp } from "react-native";
import { StyleSheet } from "react-native-unistyles";
import { Text } from "@/components/text/Text";

interface PillProps {
  style?: StyleProp<ViewStyle>;
  children: string;
}

export const Pill = ({ style, children }: PillProps) => {
  return (
    <View style={[styles.container, style]}>
      <Text style={styles.text} color="onTertiary">
        {children}
      </Text>
    </View>
  );
};

const styles = StyleSheet.create((theme) => ({
  container: {
    backgroundColor: theme.color.background.tertiary,
    borderRadius: theme.dimension.borderRadius.xsmall,
    paddingHorizontal: theme.spacing.core[50],
  },
  text: {
    fontFamily: theme.font.family.Inter,
    fontWeight: "800",
    lineHeight: theme.font.size[3] * 1.8,
    fontSize: theme.font.size[3],
    // fontSize: theme.font.size.core[100],
    textTransform: "uppercase",
    letterSpacing: 0.25,
  },
}));
