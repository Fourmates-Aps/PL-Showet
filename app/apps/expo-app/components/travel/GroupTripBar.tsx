// eslint-disable-next-line no-restricted-imports -- matches the Rejser screens, which style RN primitives directly.
import { Linking, Pressable, StyleProp, Text, View, ViewStyle } from "react-native";
import { StyleSheet } from "react-native-unistyles";
import { track } from "@/tracking";

/**
 * Gold call-to-action bar shown under the "Book din næste fodboldrejse" heading
 * on both Rejser pages — the signed-out landing page and the members' tab.
 *
 * One shared file (no `.native`/`.web` split), so iOS, Android and the website
 * render from the same source and cannot drift.
 *
 * The link deliberately points at `plshowet.dk/grupperejse` rather than at the
 * Travel Sense page directly: `/grupperejse` is a redirect declared in
 * `app.config.ts`, which keeps the real destination in one place. Changing the
 * trip there updates the website and both apps at once, with no release.
 */

const GOLD = "#F2C94C";
const DARK = "#0E0A16";

const GROUP_TRIP_URL = "https://plshowet.dk/grupperejse";

const openGroupTrip = () => {
  /* Same event the other outbound travel links use — `/grupperejse` lands on
     Travel Sense too. `source` separates it in the funnel. */
  track("REJSER_OPEN_TRAVEL_SENSE", { url: GROUP_TRIP_URL, source: "group_trip_bar" });
  Linking.openURL(GROUP_TRIP_URL).catch(() => {});
};

interface GroupTripBarProps {
  /** Per-page positioning (the landing page centres it; the tab left-aligns it). */
  style?: StyleProp<ViewStyle>;
}

export const GroupTripBar = ({ style }: GroupTripBarProps) => (
  <View style={[styles.wrapper, style]}>
    <Pressable
      style={styles.bar}
      onPress={openGroupTrip}
      accessibilityRole="link"
      accessibilityLabel="Kom med på grupperejse — åbner plshowet.dk/grupperejse"
    >
      <Text style={styles.label}>Kom med på grupperejse</Text>
    </Pressable>
  </View>
);

const styles = StyleSheet.create({
  wrapper: {
    width: "100%",
    maxWidth: 560,
    marginBottom: 24,
  },
  bar: {
    backgroundColor: GOLD,
    borderRadius: 12,
    paddingVertical: 15,
    paddingHorizontal: 22,
    alignItems: "center",
    justifyContent: "center",
  },
  label: {
    fontFamily: "InterSemiBold",
    fontSize: 13,
    letterSpacing: 0.4,
    color: DARK,
    textAlign: "center",
    /* The site's gold CTAs are uppercase ("FIND REJSER PÅ TRAVEL SENSE"), and so
       is the bar in the reference screenshot. Delete this line for sentence case. */
    textTransform: "uppercase",
  },
});
