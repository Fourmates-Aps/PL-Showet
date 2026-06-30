import { View, ViewStyle, StyleProp } from "react-native";
import { StyleSheet } from "react-native-unistyles";
import { IconSize } from "@/theme/dimension/icon";
import { Icon } from "./icon/Icon";

interface MembersIconProps {
  style?: StyleProp<ViewStyle>;
  size?: IconSize;
}

export const MembersIcon = ({ style, size = "xs" }: MembersIconProps) => {
  return (
    <View style={[styles.container(size), style]}>
      <View style={styles.icon}>
        <Icon variant="filled" name="Star" size={size} color="onAccent" />
      </View>
    </View>
  );
};

const styles = StyleSheet.create((theme) => ({
  container: (size: IconSize) => ({
    borderRadius: theme.dimension.borderRadius.round,
    backgroundColor: theme.color.background.accent,
    width: theme.dimension.icon[size],
    height: theme.dimension.icon[size],
    alignItems: "center",
    justifyContent: "center",
  }),
  icon: {
    transform: [{ scale: 0.6 }],
  },
}));
