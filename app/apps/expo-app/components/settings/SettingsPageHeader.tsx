// eslint-disable-next-line no-restricted-imports -- web settings pages use RN primitives directly.
import { Text, View } from "react-native";
import { StyleSheet } from "react-native-unistyles";

const GRAY = "#9CA3AF";
const CLOUD = "#FAF9FB";

/** Shared title block for the web settings sub-pages, matching the settings hub. */
export function SettingsPageHeader({ title, subtitle }: { title: string; subtitle?: string }) {
  return (
    <View style={styles.wrap}>
      <Text style={styles.h1}>{title}</Text>
      {!!subtitle && <Text style={styles.sub}>{subtitle}</Text>}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { marginBottom: 24 },
  h1: { fontFamily: "GoboldBold", fontSize: 28, color: CLOUD, marginBottom: 8 },
  sub: { fontFamily: "Lato", fontSize: 14, color: GRAY, lineHeight: 22, maxWidth: 520 },
});
