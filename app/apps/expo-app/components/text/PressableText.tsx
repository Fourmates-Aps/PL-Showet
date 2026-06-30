import { multiplier } from "@/theme/font/multiplier";
import { Text as RNText } from "react-native"; // eslint-disable-line no-restricted-imports
import { TextProps } from "./types";
import { styles } from "@/components/text/styles";

export const PressableText = ({
  maxFontSizeMultiplier = multiplier.text,
  size,
  color,
  style,
  align,
  accessibilityRole = "text",
  testID = "text",
  ref,
  variant,
  ...props
}: TextProps) => {
  styles.useVariants({ variant });

  return (
    <RNText
      ref={ref}
      maxFontSizeMultiplier={maxFontSizeMultiplier}
      style={[styles.text({ size, color, align }), style]}
      accessibilityRole={accessibilityRole}
      testID={testID}
      {...props}
    />
  );
};

PressableText.displayName = "PressableText";
