import { View } from "react-native";
import { StyleSheet } from "react-native-unistyles";
// eslint-disable-next-line no-restricted-imports
import { Text } from "react-native";
import { antonLineBox } from "@/utils/antonLineBox";

/**
 * Header block shared across the auth funnel. Reframes each screen as an entry
 * to the clubhouse: a gold eyebrow, a condensed Anton headline, and a quiet
 * supporting line. Left-aligned so the type does the work rather than a centred,
 * templated title.
 *
 * Native twin of `AuthHeader.tsx`, which the website renders. Identical except the
 * headline's line box: its 1.04 line height is far below Anton's natural 1.5, which
 * iOS draws by cutting the tops off the capitals. See `antonLineBox`.
 */
interface AuthHeaderProps {
  eyebrow: string;
  title: string;
  subtitle?: string;
}

export const AuthHeader = ({ eyebrow, title, subtitle }: AuthHeaderProps) => (
  <View style={styles.container}>
    <View style={styles.eyebrowRow}>
      <View style={styles.rule} />
      <Text style={styles.eyebrow}>{eyebrow}</Text>
    </View>

    <Text style={styles.title} maxFontSizeMultiplier={1.1}>
      {title}
    </Text>

    {!!subtitle && <Text style={styles.subtitle}>{subtitle}</Text>}
  </View>
);

const styles = StyleSheet.create((theme) => ({
  container: {
    width: "100%",
    alignItems: "flex-start",
    marginBottom: theme.spacing.core[150],
  },
  eyebrowRow: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: theme.spacing.core[75],
  },
  rule: {
    width: 22,
    height: 2,
    borderRadius: 2,
    backgroundColor: theme.color.foreground.secondary,
    marginRight: theme.spacing.core[50],
  },
  eyebrow: {
    fontFamily: theme.font.family.InterSemiBold,
    fontSize: 12,
    letterSpacing: 1.6,
    textTransform: "uppercase",
    color: theme.color.foreground.secondary,
  },
  title: {
    fontFamily: theme.font.family.Anton,
    fontSize: theme.font.size[8],
    lineHeight: theme.font.size[8] * 1.04,
    ...antonLineBox(theme.font.size[8], theme.font.size[8] * 1.04),
    letterSpacing: 0.5,
    textTransform: "uppercase",
    color: theme.color.foreground.primary,
  },
  subtitle: {
    fontFamily: theme.font.family.Inter,
    fontSize: theme.font.size[4],
    lineHeight: theme.font.size[4] * 1.4,
    color: theme.color.foreground.tertiary,
    marginTop: theme.spacing.core[100],
    maxWidth: 360,
  },
}));
