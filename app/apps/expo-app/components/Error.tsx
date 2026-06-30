import { Text } from "./text/Text";
import { TextProps } from "./text/types";
import { ReactNode } from "react";
import { StyleProp, View, ViewStyle } from "react-native";
import { StyleSheet } from "react-native-unistyles";

interface ErrorProps extends Partial<Pick<TextProps, "size" | "testID">> {
  style?: StyleProp<ViewStyle>;
  // iconProps?: IIcon;
  children: ReactNode;
}

export const Error = ({ style, children, size = 6, testID }: ErrorProps) => (
  <View style={[styles.container, style]} testID={testID}>
    {/* <Icon color="red-500" size={ICON_SIZE} name="warning" style={styles.errorIcon} /> */}
    <Text color="attention">{children}</Text>
  </View>
);

const styles = StyleSheet.create({
  container: {
    flexDirection: "row",
  },
  errorIcon: {
    // marginRight: spacing.xs,
  },
});
