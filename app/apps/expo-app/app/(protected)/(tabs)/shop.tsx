// eslint-disable-next-line no-restricted-imports -- web screen uses RN primitives directly (matches sibling web screens).
import { Image, ScrollView, Text, useWindowDimensions, View } from "react-native";
import { StyleSheet } from "react-native-unistyles";
import { webAsset } from "@/utils/webAsset";

const DARK = "#0E0A16";
const GOLD = "#F2C94C";
const GRAY = "#9CA3AF";
const CLOUD = "#FAF9FB";
const BORDER = "rgba(255,255,255,0.08)";

export default function ShopComingSoon() {
  const { width } = useWindowDimensions();
  const isDesktop = width >= 900;

  return (
    <ScrollView style={styles.page} contentContainerStyle={styles.pageContent}>
      <View style={[styles.inner, isDesktop && styles.innerDesktop]}>
        <Text style={styles.eyebrow}>SHOP</Text>

        <View style={styles.imageWrap}>
          {/* `webAsset` leaves the path alone on web and prefixes the site origin on
            native, where a root-relative uri has nothing to resolve against and the
            image silently fails to load. */}
          <Image source={{ uri: webAsset("/images/app/pls-hosts.png") }} style={styles.image} resizeMode="cover" />
          <View style={styles.imageScrim} />
          <View style={styles.badge}>
            <Text style={styles.badgeText}>KOMMER SNART</Text>
          </View>
        </View>

        <Text style={[styles.title, isDesktop && styles.titleDesktop]}>Shoppen åbner snart</Text>
        {/* <Text style={styles.subtitle}>
          Vi er ved at gøre PL Showet-shoppen klar. Snart kan du få fat i officielle varer her — hold øje!
        </Text> */}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: DARK },
  pageContent: { flexGrow: 1, paddingBottom: 80, alignItems: "center", justifyContent: "center" },
  inner: {
    paddingHorizontal: 20,
    paddingTop: 40,
    alignItems: "center",
    width: "100%",
    maxWidth: 640,
  },
  innerDesktop: { _web: { marginHorizontal: "auto" as any, paddingTop: 56 } },

  eyebrow: { fontFamily: "InterSemiBold", fontSize: 11, letterSpacing: 2, color: GOLD, marginBottom: 20 },

  imageWrap: {
    position: "relative",
    width: "100%",
    aspectRatio: 16 / 10,
    borderRadius: 18,
    overflow: "hidden",
    borderWidth: 1,
    borderColor: BORDER,
    backgroundColor: "#1a1020",
    marginBottom: 28,
  },
  image: { width: "100%", height: "100%" },
  imageScrim: {
    ...StyleSheet.absoluteFillObject,
    _web: { background: "linear-gradient(to top, rgba(14,10,22,0.85) 0%, rgba(14,10,22,0.15) 55%, transparent 100%)" as any },
    backgroundColor: "rgba(14,10,22,0.35)",
  },
  badge: {
    position: "absolute",
    left: 16,
    bottom: 16,
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: GOLD,
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 7,
  },
  badgeText: { fontFamily: "Anton", fontSize: 12, letterSpacing: 1, color: DARK },

  title: { fontFamily: "Anton", fontSize: 30, color: CLOUD, textAlign: "center", marginBottom: 12 },
  titleDesktop: { fontSize: 40 },
  subtitle: { fontFamily: "Inter", fontSize: 15, lineHeight: 24, color: GRAY, textAlign: "center", maxWidth: 460 },
});
