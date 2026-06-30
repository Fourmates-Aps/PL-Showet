import { StyleProp, TextStyle } from "react-native";
import { StyleSheet, UnistylesVariants } from "react-native-unistyles";
import { Text } from "./text/Text";
import { core } from "@/theme/color/core";

type Variant = UnistylesVariants<typeof styles>;

interface LabelProps extends Variant {
  style?: StyleProp<TextStyle>;
}

const text = {
  live: "LIVE",
  motw: "MOTW x2",
  ft: "FT",
  undefined: "",
};

export const Label = ({ style, variant }: LabelProps) => {
  styles.useVariants({ variant });

  return (
    <Text variant="black" style={[styles.text, style]} size={3}>
      {text[variant || "live"]}
    </Text>
  );
};

const styles = StyleSheet.create((theme) => ({
  text: {
    paddingHorizontal: theme.spacing.core[25],
    borderRadius: theme.dimension.borderRadius.xsmall,
    lineHeight: theme.font.size[4],
    paddingBottom: 1,

    variants: {
      variant: {
        live: {
          backgroundColor: theme.color.background.attention,
          color: core["neutral-100"],
        },
        motw: {
          backgroundColor: theme.color.background.motw,
          color: theme.color.foreground.onMotw,
        },
        ft: {
          backgroundColor: "transparent",
          color: core["neutral-700"],
        },
      },
    },
  },
}));
