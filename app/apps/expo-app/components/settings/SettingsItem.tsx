import { Text } from "@/components/text/Text";
import { core } from "@/theme/color/core";
import { TouchableOpacity, TouchableOpacityProps, View } from "react-native";
import { StyleSheet } from "react-native-unistyles";
import { Icon, IconOutlineProps } from "../icon/Icon";
import { PrimaryLoading } from "../Button";

export interface SettingsItemProps extends Pick<TouchableOpacityProps, "onPress"> {
  children: string;
  icon?: IconOutlineProps["name"] | "Loading";
}

export function SettingsItem({ children, onPress, icon = "ArrowRight" }: SettingsItemProps) {
  return (
    <View style={styles.container}>
      <TouchableOpacity onPress={onPress} style={styles.content} activeOpacity={0.7}>
        <Text>{children}</Text>
        {icon === "Loading" ? <PrimaryLoading /> : <Icon name={icon} />}
      </TouchableOpacity>
      <View style={styles.divider} />
    </View>
  );
}

const styles = StyleSheet.create((theme) => ({
  container: {
    width: "100%",
    marginBottom: -1,
  },
  content: {
    height: theme.dimension.profile.itemSize,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: theme.spacing.section.paddingHorizontal,
  },
  divider: {
    backgroundColor: core["purple-900"],
    marginHorizontal: theme.spacing.section.paddingHorizontal,
    height: 1,
    boxSizing: "border-box",
  },
}));
