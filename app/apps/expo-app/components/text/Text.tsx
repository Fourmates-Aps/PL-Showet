import { multiplier } from "@/theme/font/multiplier";
import { PropsWithChildren } from "react";
import { SkeletonText } from "../Skeleton";
// @ts-expect-error - NativeText is not defined in the global scope
import { NativeText } from "react-native/Libraries/Text/TextNativeComponent";
import { styles } from "@/components/text/styles";
import { TextProps } from "@/components/text/types";
import { isWeb } from "@/utils/isIOS";
// eslint-disable-next-line no-restricted-imports
import { Text as RNText } from "react-native";

const BaseText = isWeb ? RNText : NativeText;

export function Text({
  maxFontSizeMultiplier = multiplier.text,
  size,
  color,
  style,
  align,
  accessibilityRole = "text",
  testID = "text",
  variant,
  children,
  loading: isLoading = false,
  skeletonProps,
  ...props
}: PropsWithChildren<TextProps>) {
  styles.useVariants({ variant });

  const baseStyle = styles.text({ size, color, align });

  if (isLoading)
    return (
      <SkeletonText {...skeletonProps} loading={isLoading}>
        <BaseText maxFontSizeMultiplier={maxFontSizeMultiplier} style={[baseStyle, style]} aria-hidden={true} {...props}>
          {`Loading...${variant}${variant}`}
        </BaseText>
      </SkeletonText>
    );

  return (
    <BaseText
      maxFontSizeMultiplier={maxFontSizeMultiplier}
      style={[baseStyle, style]}
      accessibilityRole={accessibilityRole}
      testID={testID}
      {...props}
    >
      {children}
    </BaseText>
  );
}
