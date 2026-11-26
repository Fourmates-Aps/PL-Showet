// eslint-disable-next-line no-restricted-imports -- partner page styles RN primitives directly (matches sibling web screens).
import { Image, Linking, Pressable, ScrollView, Text, useWindowDimensions, View } from "react-native";
import { StyleSheet } from "react-native-unistyles";
import { LinearGradient } from "expo-linear-gradient";
import { router } from "expo-router";
import { IconArrowDown, IconCalendarEvent } from "@tabler/icons-react-native";
import { webAsset } from "@/utils/webAsset";

// Destinations to wire once hairplant provides them (booking, vote, sub-pages).
const LINKS = {
  vote: "/player-vote", // "Stem nu" → player-of-the-week vote
  book: "", // "Book en tid" → hairplant booking flow
  karinger: "/karinger", // winners / kåringer page
  om: "", // about hairplant
};

// Placeholder media from the existing platform; swap for hairplant's assets later.
const IMG = {
  hero: "/images/hairplant/stadium.jpg",
  beforeAfter: "/images/hairplant/before-after.jpg",
  jersey: "/images/hairplant/jerseys.png",
  karinger: "/images/hairplant/fans.jpg",
  om: "/images/hairplant/team-hairplant.jpg",
};

const DESKTOP = 760;

const openHref = (href: string) => {
  if (!href) return;
  if (href.startsWith("/")) router.push(href as never);
  else Linking.openURL(href);
};

export default function Hairplant() {
  const { width } = useWindowDimensions();
  const isWide = width >= DESKTOP;

  return (
    <ScrollView style={styles.page} contentContainerStyle={styles.pageContent} showsVerticalScrollIndicator={false}>
      <View style={[styles.inner, isWide && styles.innerWide]}>
        {/* Brand */}
        <View style={styles.brandWrap}>
          <Image
            source={{ uri: webAsset("/images/hairplant/hairplant-wordmark-olive.png") }}
            style={[styles.wordmark, isWide && styles.wordmarkWide]}
            resizeMode="contain"
          />
          <Text style={styles.partner}>OFFICIEL PL SHOWET-PARTNER</Text>
        </View>

        {/* Hero — vote */}
        <Pressable style={[styles.hero, isWide && styles.heroWide]} onPress={() => openHref(LINKS.vote)} accessibilityRole="button">
          <Image source={{ uri: webAsset(IMG.hero) }} style={styles.heroImg} resizeMode="cover" />
          <LinearGradient
            colors={["rgba(8,8,10,0.2)", "rgba(8,8,10,0.86)", "rgba(8,8,10,0.98)"]}
            locations={[0, 0.5, 1]}
            style={styles.heroScrim}
          />
          <LinearGradient
            colors={["rgba(8,8,10,0.85)", "rgba(8,8,10,0)"]}
            start={{ x: 0, y: 0.5 }}
            end={{ x: 0.9, y: 0.5 }}
            style={styles.heroScrim}
          />
          <View style={[styles.heroBody, isWide && styles.heroBodyWide]}>
            <Text style={[styles.heroTitle, isWide && styles.heroTitleWide]}>
              STEM PÅ{"\n"}
              <Text style={styles.heroAccent}>UGENS & MÅNEDENS SPILLER</Text> &{"\n"}
              VIND EN MYSTERY BOX!
            </Text>
            <View style={styles.heroCta}>
              <Text style={styles.heroCtaText}>STEM NU</Text>
            </View>
          </View>
        </Pressable>

        {/* Book a time (cream) */}
        <View style={styles.bookWrap}>
          <Pressable style={styles.book} onPress={() => openHref(LINKS.book)} accessibilityRole="button">
            <View style={[styles.bookIcon, isWide && styles.bookIconWide]}>
              <IconCalendarEvent size={isWide ? 92 : 60} color={SLATE} strokeWidth={1.6} />
            </View>
            <View style={styles.bookBody}>
              <Text style={[styles.bookTitle, isWide && styles.bookTitleWide]}>BOOK EN TID I DAG!</Text>
              <Text style={[styles.bookSub, isWide && styles.bookSubWide]}>TIL EN GRATIS & UFORPLIGTENDE SNAK MED TEAM HAIRPLANT!</Text>
            </View>
          </Pressable>
          <View style={styles.arrowBadge}>
            <IconArrowDown size={26} color={GOLD} strokeWidth={2.5} />
          </View>
        </View>

        {/* Jersey offer (forest) */}
        <View style={styles.offer}>
          <Image source={{ uri: webAsset(IMG.beforeAfter) }} style={[styles.offerPhoto, isWide && styles.offerPhotoWide]} resizeMode="cover" />
          <View style={styles.offerBody}>
            <Text style={[styles.offerTitle, isWide && styles.offerTitleWide]}>{"VI GI'R EN FODBOLDTRØJE"}</Text>
            <Text style={styles.offerSub}>
              TIL EN VÆRDI AF OP TIL <Text style={styles.offerStrong}>2000 KRONER</Text> NÅR DU BESTILLER DIN HÅRTRANSPLANTATION!
            </Text>
          </View>
          <Image source={{ uri: webAsset(IMG.jersey) }} style={[styles.offerJersey, isWide && styles.offerJerseyWide]} resizeMode="cover" />
        </View>

        {/* Two tiles */}
        <View style={styles.tiles}>
          <Pressable style={styles.tile} onPress={() => openHref(LINKS.karinger)} accessibilityRole="button">
            <Image source={{ uri: webAsset(IMG.karinger) }} style={styles.tileImg} resizeMode="cover" />
            <LinearGradient colors={["rgba(8,8,10,0.25)", "rgba(8,8,10,0.75)"]} style={styles.tileScrim} />
            <Text style={[styles.tileLabel, isWide && styles.tileLabelWide]}>KÅRINGER</Text>
          </Pressable>
          <Pressable style={styles.tile} onPress={() => openHref(LINKS.om)} accessibilityRole="button">
            <Image source={{ uri: webAsset(IMG.om) }} style={styles.tileImg} resizeMode="cover" />
            <LinearGradient colors={["rgba(8,8,10,0.25)", "rgba(8,8,10,0.75)"]} style={styles.tileScrim} />
            <Text style={[styles.tileLabel, isWide && styles.tileLabelWide]}>OM{"\n"}HAIRPLANT</Text>
          </Pressable>
        </View>
      </View>
    </ScrollView>
  );
}

const DARK = "#0E0A16";
const GOLD = "#DADC9D";
const SLATE = "#1E3233";
const INK = "#1E3233";
const CLOUD = "#F5F3F8";
const GOLD_BORDER = "rgba(218,220,157,0.32)";

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: DARK },
  pageContent: { flexGrow: 1, paddingBottom: 96 },
  inner: { paddingHorizontal: 16, paddingTop: 20, gap: 20 },
  innerWide: { maxWidth: 720, width: "100%", alignSelf: "center", paddingHorizontal: 24, paddingTop: 28, gap: 24 },

  // Brand
  brandWrap: { alignItems: "center", gap: 6, paddingVertical: 8 },
  wordmark: { width: 150, height: 41 },
  wordmarkWide: { width: 182, height: 50 },
  partner: { fontFamily: "InterSemiBold", fontSize: 12, letterSpacing: 1, color: CLOUD, textTransform: "uppercase", textAlign: "center" },

  // Hero
  hero: {
    minHeight: 280,
    borderRadius: 22,
    overflow: "hidden",
    justifyContent: "flex-end",
    _web: { cursor: "pointer" as never, boxShadow: "0 20px 46px -20px rgba(0,0,0,0.85)" as never },
  },
  heroWide: { minHeight: 360 },
  heroImg: { ...StyleSheet.absoluteFillObject, width: "100%", height: "100%" },
  heroScrim: { ...StyleSheet.absoluteFillObject },
  heroBody: { padding: 18, gap: 14 },
  heroBodyWide: { padding: 28, gap: 20 },
  heroTitle: { fontFamily: "Anton", fontSize: 23, lineHeight: 27, letterSpacing: 0.3, color: CLOUD, textTransform: "uppercase" },
  heroTitleWide: { fontSize: 34, lineHeight: 38, letterSpacing: 0.4 },
  heroAccent: { color: GOLD },
  heroCta: { alignSelf: "flex-start", backgroundColor: GOLD, borderRadius: 999, paddingVertical: 13, paddingHorizontal: 28 },
  heroCtaText: { fontFamily: "Anton", fontSize: 15, letterSpacing: 1, color: INK },

  // Book card
  bookWrap: { position: "relative", marginBottom: 6 },
  book: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
    backgroundColor: GOLD,
    borderRadius: 22,
    padding: 18,
    _web: { cursor: "pointer" as never, boxShadow: "0 18px 40px -22px rgba(0,0,0,0.7)" as never },
  },
  bookIcon: { width: 72, alignItems: "center", justifyContent: "center" },
  bookIconWide: { width: 110 },
  bookBody: { flex: 1, gap: 6 },
  bookTitle: { fontFamily: "Anton", fontSize: 21, lineHeight: 23, letterSpacing: 0.3, color: INK, textTransform: "uppercase" },
  bookTitleWide: { fontSize: 26, lineHeight: 28 },
  bookSub: { fontFamily: "Anton", fontSize: 14, lineHeight: 18, letterSpacing: 0.2, color: INK, textTransform: "uppercase" },
  bookSubWide: { fontSize: 18, lineHeight: 22 },
  arrowBadge: {
    position: "absolute",
    bottom: -18,
    alignSelf: "center",
    width: 52,
    height: 52,
    borderRadius: 999,
    backgroundColor: "#0E0A16",
    alignItems: "center",
    justifyContent: "center",
    zIndex: 3,
  },

  // Jersey offer
  offer: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
    backgroundColor: SLATE,
    borderWidth: 1,
    borderColor: GOLD_BORDER,
    borderRadius: 22,
    padding: 14,
    _web: { boxShadow: "0 18px 40px -22px rgba(0,0,0,0.7)" as never },
  },
  offerPhoto: { width: 90, height: 128, borderRadius: 12, backgroundColor: "#0E0A16" },
  offerPhotoWide: { width: 110, height: 150, borderRadius: 14 },
  offerBody: { flex: 1, gap: 6 },
  offerTitle: { fontFamily: "Anton", fontSize: 19, lineHeight: 22, letterSpacing: 0.3, color: GOLD, textTransform: "uppercase" },
  offerTitleWide: { fontSize: 24, lineHeight: 26, letterSpacing: 0.4 },
  offerSub: { fontFamily: "InterSemiBold", fontSize: 12, lineHeight: 17, color: CLOUD, textTransform: "uppercase" },
  offerStrong: { fontFamily: "Anton", color: GOLD, fontSize: 14 },
  offerJersey: { width: 62, height: 128, borderRadius: 10 },
  offerJerseyWide: { width: 76, height: 150, borderRadius: 12 },

  // Tiles
  tiles: { flexDirection: "row", gap: 14 },
  tile: {
    flex: 1,
    aspectRatio: 0.82,
    borderRadius: 20,
    overflow: "hidden",
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: SLATE,
    borderWidth: 1,
    borderColor: GOLD_BORDER,
    _web: { cursor: "pointer" as never, boxShadow: "0 16px 34px -20px rgba(0,0,0,0.75)" as never },
  },
  tileImg: { ...StyleSheet.absoluteFillObject, width: "100%", height: "100%" },
  tileScrim: { ...StyleSheet.absoluteFillObject },
  tileLabel: {
    fontFamily: "Anton",
    fontSize: 21,
    lineHeight: 23,
    letterSpacing: 0.4,
    color: CLOUD,
    textTransform: "uppercase",
    textAlign: "center",
    zIndex: 2,
  },
  tileLabelWide: { fontSize: 26, lineHeight: 28, letterSpacing: 0.5 },
});
