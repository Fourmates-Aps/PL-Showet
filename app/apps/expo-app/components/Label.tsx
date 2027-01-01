import { StyleProp, TextStyle } from "react-native";
import { StyleSheet, UnistylesVariants } from "react-native-unistyles";
import { Text } from "./text/Text";
import { core } from "@/theme/color/core";
import { GOLD, PANEL } from "@/components/fixtures/palette";

type Variant = UnistylesVariants<typeof styles>;

interface LabelProps extends Variant {
  style?: StyleProp<TextStyle>;
}

const text = {
  live: "LIVE",
  // Spelled out rather than "MOTW x2": the abbreviation meant nothing to anyone
  // who had not already read the rules.
  motw: "Match of the Week x2",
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
          backgroundColor: PANEL,
          color: GOLD,
        },
        ft: {
          backgroundColor: "transparent",
          color: core["neutral-700"],
        },
      },
    },
  },
}));
