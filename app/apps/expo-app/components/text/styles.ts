import { variantFontSizes } from "@/theme/font/size";
import { StyleSheet } from "react-native-unistyles";
import { TextStyleProps } from "./types";
import { isAndroid } from "@/utils/isIOS";


export const styles = StyleSheet.create((theme) => ({
  text: ({ size, color = "primary", align = "left" }: TextStyleProps) => ({
    color: theme.color.foreground[color],
    textAlign: align,
    fontSize: theme.font.size[size || 4],
    lineHeight: theme.font.size[size || 4] * theme.font.lineHeight.text,

    variants: {
      variant: {
        fixture: {
          fontSize: size ? theme.font.size[size] : variantFontSizes.fixture,
          lineHeight: (size ? theme.font.size[size] : variantFontSizes.fixture) * theme.font.lineHeight.heading,
          fontWeight: 600,
          fontFamily: theme.font.family.Anton,
        },
        smallTitle: {
          fontWeight: "bold",
          fontFamily: theme.font.family.Inter,
          textAlign: "center",
          marginBottom: theme.spacing.core[150],
          marginTop: isAndroid ? theme.spacing.core[400] : theme.spacing.core[100] ,
        },
        h1: {
          fontSize: variantFontSizes.h1,
          lineHeight: variantFontSizes.h1 * theme.font.lineHeight.heading,
          fontFamily: theme.font.family.Anton,
          textTransform: "uppercase",
          marginBottom: theme.spacing.typography.h1marginBottom,
        },
        h2: {
          fontSize: variantFontSizes.h2,
          lineHeight: variantFontSizes.h2 * theme.font.lineHeight.heading,
          fontFamily: theme.font.family.Anton,
          textTransform: "uppercase",
          marginBottom: theme.spacing.typography.h2marginBottom,
        },
        h3: {
          fontSize: variantFontSizes.h3,
          lineHeight: variantFontSizes.h3 * theme.font.lineHeight.heading,
          fontFamily: theme.font.family.Anton,
          textTransform: "uppercase",
          marginBottom: theme.spacing.typography.h3marginBottom,
        },
        h4: {
          fontSize: variantFontSizes.h4,
          lineHeight: variantFontSizes.h4 * theme.font.lineHeight.heading,
          fontFamily: theme.font.family.Anton,
          textTransform: "uppercase",
          marginBottom: theme.spacing.typography.h3marginBottom,
        },
        display: {
          fontFamily: theme.font.family.Anton,
        },
        bold: {
          // fontWeight: "600",
          fontFamily: theme.font.family.InterSemiBold,
          letterSpacing: 0.2,
        },
        black: {
          // fontWeight: "800",
          fontFamily: theme.font.family.InterBold,
          letterSpacing: 0.2,
        },
        body: {
          fontFamily: theme.font.family.Inter,
          marginBottom: theme.spacing.core[100],
          fontWeight: "400",
        },
        link: {
          textDecorationLine: "underline",
          fontFamily: theme.font.family.Inter,
          fontWeight: "400",
        },
        default: {
          fontFamily: theme.font.family.Inter,
          fontWeight: "400",
        },
      },
    },
  }),
}));
