// eslint-disable-next-line no-restricted-imports -- matches the sibling settings screens, which style RN primitives directly.
import { ScrollView, Text, View } from "react-native";
import { StyleSheet } from "react-native-unistyles";
import { IconMessageCircle } from "@tabler/icons-react-native";
import { SettingsPageHeader } from "@/components/settings/SettingsPageHeader";

/**
 * Native twin of `settings/feedback.tsx`.
 *
 * The route file is shared with the website's build, so this sits beside it. The
 * screen is the same two sentences it has always been, restyled onto the
 * settings design — no action was added, because it has never had one. Nothing
 * links to it in either app today; it is reachable by URL only.
 */

const DARK = "#0E0A16";
const PANEL = "#1C1625";
const GOLD = "#F2C94C";
const GRAY = "#9CA3AF";
const BORDER = "rgba(255,255,255,0.08)";

export default function Feedback() {
  return (
    <ScrollView style={styles.page} contentContainerStyle={styles.pageContent} showsVerticalScrollIndicator={false}>
      <View style={styles.inner}>
        <SettingsPageHeader title="Feedback" subtitle="Har du ris, ros eller noget andet på hjertet?" />

        <View style={styles.card}>
          <View style={styles.iconWrap}>
            <IconMessageCircle size={20} color={GOLD} />
          </View>
          <Text style={styles.body}>Vi arbejder konstant på at udvikle PL Showet, og vi vil mægtig gerne høre netop din mening.</Text>
        </View>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: DARK },
  pageContent: { flexGrow: 1, paddingBottom: 80 },
  inner: { paddingHorizontal: 20, paddingTop: 28 },
  card: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
    backgroundColor: PANEL,
    borderWidth: 1,
    borderColor: BORDER,
    borderRadius: 16,
    padding: 18,
    marginBottom: 20,
  },
  iconWrap: {
    width: 44,
    height: 44,
    borderRadius: 12,
    backgroundColor: "rgba(242,201,76,0.12)",
    alignItems: "center",
    justifyContent: "center",
  },
  body: { flex: 1, fontFamily: "Inter", fontSize: 14, lineHeight: 22, color: GRAY },
});
