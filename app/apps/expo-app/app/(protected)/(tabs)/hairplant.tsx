// eslint-disable-next-line no-restricted-imports -- partner page styles RN primitives directly (twin of hairplant.web.tsx).
import { Image, Linking, Pressable, ScrollView, Text, useWindowDimensions, View } from "react-native";
import { StyleSheet } from "react-native-unistyles";
import { LinearGradient } from "expo-linear-gradient";
import { router } from "expo-router";
import { IconArrowDown, IconCalendarEvent } from "@tabler/icons-react-native";
import { webAsset } from "@/utils/webAsset";

// Destinations to wire once hairplant provides them (booking, vote, sub-pages).
const LINKS = {
  vote: "", // "Stem nu" → ugens/månedens spiller vote
  book: "", // "Book en tid" → hairplant booking flow
  karinger: "", // winners / kåringer page
  om: "", // about hairplant
};

// Placeholder media from the existing platform; swap for hairplant's assets later.
const IMG = {
  hero: "/images/app/become-member.jpg",
  beforeAfter: "/images/app/agger.jpg",
  jersey: "/images/app/jersey.jpg",
  karinger: "/images/app/win-shirts.jpg",
  om: "/images/team.jpg",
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
          <Text style={[styles.wordmark, isWide && styles.wordmarkWide]}>hairplant</Text>
          <Text style={styles.partner}>OFFICIEL PL SHOWET-PARTNER</Text>
        </View>

        {/* Hero — vote */}
        <Pressable style={[styles.hero, isWide && styles.heroWide]} onPress={() => openHref(LINKS.vote)} accessibilityRole="button">
          <Image source={{ uri: webAsset(IMG.hero) }} style={styles.heroImg} resizeMode="cover" />
          <LinearGradient colors={["rgba(8,8,10,0.55)", "rgba(8,8,10,0.82)"]} style={styles.heroScrim} />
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
const GOLD = "#E8C65A";
const SLATE = "#171320";
const INK = "#0E0A16";
const CLOUD = "#F5F3F8";
const GOLD_BORDER = "rgba(232,198,90,0.38)";

const CARD_SHADOW = { shadowColor: "#000", shadowOffset: { width: 0, height: 14 }, shadowOpacity: 0.45, shadowRadius: 22, elevation: 10 };

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: DARK },
  pageContent: { flexGrow: 1, paddingBottom: 96 },
  inner: { paddingHorizontal: 16, paddingTop: 20, gap: 20 },
  innerWide: { maxWidth: 720, width: "100%", alignSelf: "center", paddingHorizontal: 24, paddingTop: 28, gap: 24 },

  // Brand
  brandWrap: { alignItems: "center", gap: 6, paddingVertical: 8 },
  wordmark: { fontFamily: "Anton", fontSize: 34, letterSpacing: 0.5, color: CLOUD },
  partner: { fontFamily: "InterSemiBold", fontSize: 13, letterSpacing: 1, color: CLOUD, textTransform: "uppercase" },

  // Hero
  hero: { minHeight: 340, borderRadius: 22, overflow: "hidden", justifyContent: "flex-end", ...CARD_SHADOW },
  heroImg: { ...StyleSheet.absoluteFillObject, width: "100%", height: "100%" },
  heroScrim: { ...StyleSheet.absoluteFillObject },
  heroBody: { padding: 24, gap: 18 },
  heroTitle: { fontFamily: "Anton", fontSize: 34, lineHeight: 38, letterSpacing: 0.4, color: CLOUD, textTransform: "uppercase" },
  heroAccent: { color: GOLD },
  heroCta: { alignSelf: "flex-start", backgroundColor: GOLD, borderRadius: 999, paddingVertical: 14, paddingHorizontal: 32 },
  heroCtaText: { fontFamily: "Anton", fontSize: 16, letterSpacing: 1, color: INK },

  // Book card
  bookWrap: { position: "relative", marginBottom: 6 },
  book: { flexDirection: "row", alignItems: "center", gap: 16, backgroundColor: GOLD, borderRadius: 22, padding: 22, ...CARD_SHADOW },
  bookIcon: { width: 110, alignItems: "center", justifyContent: "center" },
  bookBody: { flex: 1, gap: 8 },
  bookTitle: { fontFamily: "Anton", fontSize: 26, lineHeight: 28, letterSpacing: 0.4, color: INK, textTransform: "uppercase" },
  bookSub: { fontFamily: "Anton", fontSize: 18, lineHeight: 22, letterSpacing: 0.3, color: INK, textTransform: "uppercase" },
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
    padding: 16,
    ...CARD_SHADOW,
  },
  offerPhoto: { width: 110, height: 150, borderRadius: 14, backgroundColor: "#0E0A16" },
  offerBody: { flex: 1, gap: 8 },
  offerTitle: { fontFamily: "Anton", fontSize: 24, lineHeight: 26, letterSpacing: 0.4, color: GOLD, textTransform: "uppercase" },
  offerSub: { fontFamily: "InterSemiBold", fontSize: 13, lineHeight: 19, color: CLOUD, textTransform: "uppercase" },
  offerStrong: { fontFamily: "Anton", color: GOLD, fontSize: 15 },
  offerJersey: { width: 76, height: 150, borderRadius: 12 },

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
    ...CARD_SHADOW,
  },
  tileImg: { ...StyleSheet.absoluteFillObject, width: "100%", height: "100%" },
  tileScrim: { ...StyleSheet.absoluteFillObject },
  tileLabel: {
    fontFamily: "Anton",
    fontSize: 26,
    lineHeight: 28,
    letterSpacing: 0.5,
    color: CLOUD,
    textTransform: "uppercase",
    textAlign: "center",
    zIndex: 2,
  },
});
