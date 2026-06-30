import { Link as ExpoRouterLink, LinkProps as ExpoRouterLinkProps } from "expo-router";
import { TextProps } from "./text/types";
import { PressableText } from "./text/PressableText";
import { StyleSheet } from "react-native-unistyles";

export type LinkProps = Omit<ExpoRouterLinkProps, "asChild"> & TextProps;

export const Link = ({ href, ...textProps }: LinkProps) => {
  return (
    <ExpoRouterLink href={href} style={styles.link}>
      <PressableText {...textProps} />
    </ExpoRouterLink>
  );
};

const styles = StyleSheet.create((theme) => ({
  link: {
    textDecorationLine: "underline",
    marginBottom: theme.spacing.core[50],
  },
}));
