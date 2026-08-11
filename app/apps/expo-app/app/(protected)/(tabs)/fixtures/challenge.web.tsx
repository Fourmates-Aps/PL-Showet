// eslint-disable-next-line no-restricted-imports -- matches sibling web dashboard screens which use RN Text directly.
import { Image, ScrollView, Text, useWindowDimensions, View } from "react-native";
import { StyleSheet } from "react-native-unistyles";
import { IconTool } from "@tabler/icons-react-native";

const DARK = "#0E0A16";
const PANEL = "#1C1625";
const GOLD = "#F2C94C";
const GRAY = "#9CA3AF";
const CLOUD = "#FAF9FB";
const BORDER = "rgba(255,255,255,0.08)";

export default function FixturesChallengeWeb() {
  const { width } = useWindowDimensions();
  const isDesktop = width >= 900;

  return (
    <ScrollView style={styles.page} contentContainerStyle={styles.pageContent}>
      <View style={[styles.inner, isDesktop && styles.innerDesktop]}>
        <View style={styles.card}>
          <View style={styles.iconWrap}>
            <IconTool size={26} color={GOLD} />
          </View>
          <Text style={styles.badge}>KOMMER SNART</Text>
          <Text style={styles.h1}>Challenge er i værkstedet</Text>
          <Text style={styles.body}>
            Vi har sendt Challenge en tur i værkstedet, så den er midlertidigt sat i bero. Men frygt ej — vi arbejder på at få den ud
            at leve i en opdateret udgave i nær fremtid. Vi glæder os til at vise den til jer!
          </Text>
          <Text style={styles.sign}>Alt det bedste, PL Showet</Text>

          <Image
            source={{ uri: "https://ik.imagekit.io/dhc3ewhwfu/cheers.jpg?updatedAt=1760985772264" }}
            style={styles.image}
            resizeMode="cover"
          />
        </View>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: DARK },
  pageContent: { flexGrow: 1, paddingBottom: 80, paddingTop: 24 },
  inner: { paddingHorizontal: 20 },
  innerDesktop: { _web: { maxWidth: 640, marginHorizontal: "auto" as any, width: "100%", paddingHorizontal: 40 } },
  card: {
    backgroundColor: PANEL,
    borderWidth: 1,
    borderColor: BORDER,
    borderRadius: 18,
    padding: 28,
    alignItems: "center",
  },
  iconWrap: {
    width: 56,
    height: 56,
    borderRadius: 16,
    backgroundColor: "rgba(242,201,76,0.12)",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 16,
  },
  badge: { fontFamily: "InterSemiBold", fontSize: 11, letterSpacing: 2, color: GOLD, marginBottom: 10 },
  h1: { fontFamily: "Anton", fontSize: 26, color: CLOUD, marginBottom: 12, textAlign: "center" },
  body: { fontFamily: "Inter", fontSize: 14.5, color: GRAY, lineHeight: 23, textAlign: "center", maxWidth: 460, marginBottom: 16 },
  sign: { fontFamily: "InterSemiBold", fontSize: 13, color: CLOUD, marginBottom: 24 },
  image: { width: "100%", aspectRatio: 4 / 3, borderRadius: 12, backgroundColor: "#12001a" },
});
