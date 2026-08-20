// eslint-disable-next-line no-restricted-imports -- needs RN primitives directly to size the box from a prop.
import { Text, View, ViewStyle, StyleProp } from "react-native";
import { StyleSheet } from "react-native-unistyles";
import { LinearGradient } from "expo-linear-gradient";
import { getClub } from "@/utils/getClub";
import { ClubName } from "@/types/club";

interface ClubBoxProps {
  code: ClubName;
  /** Side length in points. Radius and lettering scale with it. */
  size?: number;
  /** Stretch into a rounded pill instead of a square — for sitting beside a name. */
  pill?: boolean;
  style?: StyleProp<ViewStyle>;
}

/**
 * A club as a box of its own colours with the three-letter code on top — the
 * same treatment as the favourite-team picker, in a size that fits inline.
 *
 * Used instead of a crest because not every club ships a badge (Coventry and
 * Hull never had one), badges are copyrighted, and a club an admin adds in the
 * dashboard has no artwork at all. Colours come from `public.clubs`, so a kit
 * recoloured in the backend recolours this too.
 */
export const ClubBox = ({ code, size = 24, pill = false, style }: ClubBoxProps) => {
  const club = getClub(code);
  const gradient = (club.colors.background ?? ["#2D0539", "#1A0028"]) as [string, string, ...string[]];

  const shape: ViewStyle = pill
    ? { height: size, borderRadius: size / 2, paddingHorizontal: Math.round(size * 0.62) }
    : { width: size, height: size, borderRadius: Math.round(size * 0.28) };

  return (
    <View style={[styles.box, shape, style]}>
      <LinearGradient colors={gradient} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={StyleSheet.absoluteFillObject} />
      <Text
        style={[styles.code, { fontSize: Math.round(size * 0.42), color: club.colors.foreground }]}
        numberOfLines={1}
        // The code is decoration next to the club's name; reading it out would
        // just repeat "Arsenal" as "ARS".
        accessibilityElementsHidden
        importantForAccessibility="no"
      >
        {code}
      </Text>
    </View>
  );
};

const styles = StyleSheet.create({
  box: {
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
  },
  code: {
    fontFamily: "Anton",
    letterSpacing: 0.5,
    // Sits above the gradient fill.
    position: "relative",
  },
});
