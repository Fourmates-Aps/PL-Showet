// eslint-disable-next-line no-restricted-imports -- matches the site's screens, which style RN primitives directly.
import { Text, View } from "react-native";
import { StyleSheet } from "react-native-unistyles";
import { IconBell } from "@tabler/icons-react-native";

/**
 * Native twin of `auth/verify-email.tsx`.
 *
 * The route file is shared with the website's build, so this sits beside it.
 * Same copy, same layout — only the palette moves from the app's theme tokens to
 * the site's near-black ground and gold accent, so the screen matches the rest
 * of the sign-up flow.
 */

const DARK = "#0E0A16";
const GOLD = "#F2C94C";
const CLOUD = "#FAF9FB";

export default function VerifyEmailScreen() {
  return (
    <View style={styles.page}>
      <View style={styles.container}>
        <View style={styles.badge}>
          <IconBell size={34} color={DARK} strokeWidth={2.2} />
        </View>

        <Text style={styles.eyebrow}>Ét skridt tilbage</Text>
        <Text style={styles.title}>Bekræft din email</Text>
        <Text style={styles.body}>Vi har sendt et bekræftelseslink til din email. Åbn det for at komme ind i klubhuset.</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: DARK, alignItems: "center", justifyContent: "center", padding: 24 },
  container: { alignItems: "center", justifyContent: "center" },
  badge: {
    width: 88,
    height: 88,
    borderRadius: 44,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: GOLD,
    marginBottom: 24,
    boxShadow: "0 0 0 8px rgba(242,201,76,0.13)",
  },
  eyebrow: {
    fontFamily: "InterSemiBold",
    fontSize: 12,
    letterSpacing: 1.6,
    textTransform: "uppercase",
    color: GOLD,
    marginBottom: 8,
  },
  title: {
    fontFamily: "Anton",
    fontSize: 32,
    letterSpacing: 0.5,
    textTransform: "uppercase",
    textAlign: "center",
    color: CLOUD,
    marginBottom: 12,
  },
  body: {
    fontFamily: "Inter",
    fontSize: 15,
    lineHeight: 23,
    textAlign: "center",
    color: "rgba(250,249,251,0.6)",
    maxWidth: 300,
  },
});
