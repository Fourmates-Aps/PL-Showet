import { ReactNode } from "react";
import { TextProps as RNTextProps, StyleProp, TextStyle, View, ViewStyle } from "react-native";
import { FontSize, size as fontSize } from "../theme/font/size";
import { ForegroundColor } from "@/theme/color/foreground";
import { multiplier } from "@/theme/font/multiplier";
import { StyleSheet, UnistylesVariants } from "react-native-unistyles";
import { Reveal } from "./Reveal";
import { Text } from "./text/Text";

type Align = UnistylesVariants<typeof styles>;

type TextStyleProps = {
  size?: FontSize;
  color?: ForegroundColor;
};

export type HeadingProps = RNTextProps & {
  children: string | [string, ReactNode];
  style?: TextStyle;
  containerStyle?: StyleProp<ViewStyle>;
} & TextStyleProps &
  Align;

const HeadingText = ({ children, style, ...props }: HeadingProps) => {
  return (
    <Text style={[styles.text, style]} {...props}>
      {children}
    </Text>
  );
};

export function Heading({
  maxFontSizeMultiplier = multiplier.heading,
  size = 6,
  style,
  containerStyle,
  align,
  accessibilityRole = "header",
  testID = "heading",
  children,
  ...props
}: HeadingProps) {
  styles.useVariants({ align });

  const hasItemRight = Array.isArray(children) && typeof children[1];
  const itemRight = children[1];
  const content = hasItemRight ? children[0] : children;

  return (
    <View testID={testID} style={[styles.container, containerStyle]}>
      <HeadingText style={style} maxFontSizeMultiplier={maxFontSizeMultiplier} size={size} accessibilityRole={accessibilityRole} {...props}>
        {content}
      </HeadingText>

      {hasItemRight && <View testID="headingRight">{itemRight}</View>}
    </View>
  );
}

export type AnimatedHeadingProps = HeadingProps & { delay?: number };

export function AnimatedHeading({ children, delay = 0, testID = "heading", size = 6, ...props }: AnimatedHeadingProps) {
  return (
    <Reveal delay={delay} initialPosition={fontSize[size] * 1.2} height={fontSize[size] * 1.2}>
      <HeadingText testID={testID} size={size} {...props}>
        {children}
      </HeadingText>
    </Reveal>
  );
}

const styles = StyleSheet.create((theme) => ({
  container: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    width: "100%",
    marginBottom: theme.spacing.typography.headingMarginBottom,

    variants: {
      align: {
        left: { justifyContent: "space-between" },
        center: { justifyContent: "center" },
        right: { justifyContent: "space-between" },
      },
    },
  },
  itemRight: {},
  text: {
    textTransform: "uppercase",
    fontFamily: theme.font.family.Gobold,
  },
}));
