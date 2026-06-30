import { PropsWithChildren } from "react";
import { StyleProp, View, ViewStyle } from "react-native";
import { StyleSheet } from "react-native-unistyles";

interface ContentProps {
  style?: StyleProp<ViewStyle>;
}

export const Content = ({ style, children }: PropsWithChildren<ContentProps>) => {
  return <View style={[styles.container, style]}>{children}</View>;
};

const styles = StyleSheet.create((theme) => ({
  container: {
    paddingTop: theme.spacing.page.top,
    paddingHorizontal: theme.spacing.page.horizontal,

    _web: {
      maxWidth: theme.dimension.page.maxWidth,
      marginHorizontal: "auto",
      width: "100%",
    },
  },
}));
