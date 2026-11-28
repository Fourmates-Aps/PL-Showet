import { useEffect, useRef, useState } from "react";
// eslint-disable-next-line no-restricted-imports -- partner page styles RN primitives directly (twin of hairplant.web.tsx).
import { Animated, Image, Linking, Modal, Pressable, ScrollView, Text, useWindowDimensions, View } from "react-native";
import { StyleSheet } from "react-native-unistyles";
import { LinearGradient } from "expo-linear-gradient";
import { router } from "expo-router";
import { IconArrowDown } from "@tabler/icons-react-native";
import * as WebBrowser from "expo-web-browser";
import { antonLineBox } from "@/utils/antonLineBox";
import { imageSource } from "@/utils/staticAssets";

// Destinations to wire once hairplant provides them (booking, vote, sub-pages).
const LINKS = {
  vote: "/hairplant/player-of-the-week", // "Stem nu" → player of the week vote
  /* The booking itself, not hairplant.dk s front page. The web twin loads
     hairplant.dk/embed.js and clicks a hidden [data-hairplant-booking] button,
     which opens their booking in an iframe; a native app cannot run that embed
     script, so it opens the same page the script would have framed. Taken from
     embed.js: frameUrl() builds ORIGIN + "/embed/" + partner + params.
     Keeping /pl-showet in the path is what credits the booking to PL Showet,
     which the old link to the homepage threw away. The pages
     frame-ancestors only restricts framing, so opening it directly is fine. */
  book: "https://www.hairplant.dk/embed/pl-showet?lang=da",
  karinger: "/karinger", // winners / kåringer page
  om: "", // about hairplant
};

// Placeholder media from the existing platform; swap for hairplant's assets later.
const IMG = {
  hero: "/images/hairplant/stadium.jpg",
  beforeAfter: "/images/hairplant/before-after.jpg",
  jersey: "/images/hairplant/jerseys-two.jpg",
  karinger: "/images/hairplant/fans.jpg",
  om: "/images/hairplant/team-hairplant.jpg",
};

// Hairplant before/after photos (each a side-by-side before+after pair). Shown one
// at a time in the offer-card thumbnail as a crossfading slideshow (rotates 5s).
const OFFER_PHOTOS = [
  "/images/hairplant/before-after/8.png",
  "/images/hairplant/before-after/9.png",
  "/images/hairplant/before-after/10.png",
  "/images/hairplant/before-after/11.png",
];

// Placeholder modal copy — replace with the real offer description later.
const OFFER_MODAL = {
  title: "VI GI'R EN FODBOLDTRØJE",
  body: "Som medlem af PL Showet får du en fodboldtrøje til en værdi af op til 2000 kroner, når du bestiller din hårtransplantation hos Hairplant. Book en gratis og uforpligtende konsultation, så fortæller Team Hairplant dig alt om forløbet — og du vælger din trøje bagefter.",
};

const DESKTOP = 760;

// Crossfading before/after slideshow — one combined photo at a time. All photos
// stack absolute-fill in the box; opacity animates so the outgoing fades out as
// the incoming fades in. The box stretches to the text-block height (offerPhoto).
const BeforeAfterSlideshow = ({ photos, intervalMs = 5000 }: { photos: string[]; intervalMs?: number }) => {
  const [i, setI] = useState(0);
  const opacities = useRef(photos.map((_, idx) => new Animated.Value(idx === 0 ? 1 : 0))).current;
  useEffect(() => {
    if (photos.length < 2) return;
    const id = setInterval(() => setI((p) => (p + 1) % photos.length), intervalMs);
    return () => clearInterval(id);
  }, [photos.length, intervalMs]);
  useEffect(() => {
    Animated.parallel(
      opacities.map((v, idx) => Animated.timing(v, { toValue: idx === i ? 1 : 0, duration: 700, useNativeDriver: true })),
    ).start();
  }, [i, opacities]);
  return (
    <>
      {photos.map((p, idx) => (
        <Animated.Image key={p} source={imageSource(p)} style={[styles.slideImg, { opacity: opacities[idx] }]} resizeMode="cover" />
      ))}
    </>
  );
};

const openHref = (href: string) => {
  if (!href) return;
  if (href.startsWith("/")) return router.push(href as never);
  /* In-app browser rather than Linking: booking is a step inside the journey,
     and handing the user to Safari loses the app. expo-web-browser is already
     a dependency and a config plugin, so this needs no new native code and can
     still ship over the air. Falls back to Linking if it cannot open. */
  WebBrowser.openBrowserAsync(href).catch(() => Linking.openURL(href));
};

// Filled calendar illustration (dark teal on the olive card) — matches the mockup.
const CalendarGraphic = ({ wide }: { wide: boolean }) => (
  <View style={styles.cal}>
    <View style={styles.calRings}>
      <View style={styles.calRing} />
      <View style={styles.calRing} />
    </View>
    <View style={[styles.calBody, wide && styles.calBodyWide]}>
      <View style={[styles.calHeader, wide && styles.calHeaderWide]} />
      <View style={styles.calGrid}>
        {Array.from({ length: 12 }).map((_, i) => (
          <View key={i} style={[styles.calCell, wide && styles.calCellWide, (i === 5 || i === 9) && styles.calCellActive]} />
        ))}
      </View>
    </View>
  </View>
);

export default function Hairplant() {
  const { width } = useWindowDimensions();
  const isWide = width >= DESKTOP;
  const [offerOpen, setOfferOpen] = useState(false);

  return (
    <>
    <ScrollView style={styles.page} contentContainerStyle={styles.pageContent} showsVerticalScrollIndicator={false}>
      <View style={[styles.inner, isWide && styles.innerWide]}>
        {/* Brand */}
        <View style={styles.brandWrap}>
          <Image
            source={imageSource("/images/hairplant/hairplant-wordmark-olive.png")}
            style={[styles.wordmark, isWide && styles.wordmarkWide]}
            resizeMode="contain"
          />
          <Text style={styles.partner}>OFFICIEL PL SHOWET-PARTNER</Text>
        </View>

        {/* Hero — vote */}
        <Pressable style={[styles.hero, isWide && styles.heroWide]} onPress={() => openHref(LINKS.vote)} accessibilityRole="button">
          <Image source={imageSource(IMG.hero)} style={styles.heroImg} resizeMode="cover" />
          <LinearGradient
            colors={["rgba(31,54,51,0.28)", "rgba(22,41,41,0.44)", "rgba(13,24,25,0.58)"]}
            locations={[0, 0.5, 1]}
            style={styles.heroScrim}
          />
          <LinearGradient
            colors={["rgba(13,24,25,0.82)", "rgba(13,24,25,0)"]}
            start={{ x: 0, y: 0.5 }}
            end={{ x: 0.9, y: 0.5 }}
            style={styles.heroScrim}
          />
          <View style={[styles.heroBody, isWide && styles.heroBodyWide]}>
            <Text style={[styles.heroTitle, isWide && styles.heroTitleWide]}>
              STEM PÅ{"\n"}
              <Text style={styles.heroAccent}>UGENS SPILLER</Text> &{"\n"}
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
              <CalendarGraphic wide={isWide} />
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

        {/* Jersey offer — classic PL jerseys blended behind; before/after slideshow
            (matches text height) + text. Opens the info modal. */}
        <Pressable style={styles.offer} onPress={() => setOfferOpen(true)} accessibilityRole="button" accessibilityLabel="Se mere om tilbuddet">
          <Image source={imageSource("/images/hairplant/jerseys-offer.webp")} style={styles.offerBgImg} resizeMode="cover" />
          <LinearGradient
            colors={["rgba(27,45,46,0.94)", "rgba(27,45,46,0.82)", "rgba(27,45,46,0.58)"]}
            start={{ x: 0, y: 0.5 }}
            end={{ x: 1, y: 0.5 }}
            style={styles.offerBgImg}
          />
          <View style={[styles.offerPhoto, isWide && styles.offerPhotoWide]}>
            <BeforeAfterSlideshow photos={OFFER_PHOTOS} />
          </View>
          <View style={styles.offerBody}>
            <Text style={[styles.offerTitle, isWide && styles.offerTitleWide]}>{"VI GI'R EN FODBOLDTRØJE"}</Text>
            <Text style={styles.offerSub}>
              TIL EN VÆRDI AF OP TIL <Text style={styles.offerStrong}>2000 KRONER</Text> NÅR DU BESTILLER DIN HÅRTRANSPLANTATION!
            </Text>
          </View>
        </Pressable>

        {/* Two tiles */}
        <View style={styles.tiles}>
          <Pressable style={styles.tile} onPress={() => openHref(LINKS.karinger)} accessibilityRole="button">
            <Image source={imageSource(IMG.karinger)} style={styles.tileImg} resizeMode="cover" />
            <LinearGradient colors={["rgba(26,47,46,0.4)", "rgba(16,30,31,0.68)"]} style={styles.tileScrim} />
            <Text style={[styles.tileLabel, isWide && styles.tileLabelWide]}>KÅRINGER</Text>
          </Pressable>
          <Pressable style={styles.tile} onPress={() => openHref(LINKS.om)} accessibilityRole="button">
            <Image source={imageSource(IMG.om)} style={styles.tileImg} resizeMode="cover" />
            <LinearGradient colors={["rgba(26,47,46,0.4)", "rgba(16,30,31,0.68)"]} style={styles.tileScrim} />
            <Text style={[styles.tileLabel, isWide && styles.tileLabelWide]}>OM{"\n"}HAIRPLANT</Text>
          </Pressable>
        </View>
      </View>
    </ScrollView>

    <Modal visible={offerOpen} transparent animationType="fade" onRequestClose={() => setOfferOpen(false)}>
      <Pressable style={styles.modalBackdrop} onPress={() => setOfferOpen(false)}>
        <Pressable style={[styles.modalCard, isWide && styles.modalCardWide]} onPress={() => {}}>
          <Image source={imageSource("/images/hairplant/jerseys-offer.webp")} style={styles.offerBgImg} resizeMode="cover" />
          <LinearGradient
            colors={["rgba(27,45,46,0.95)", "rgba(27,45,46,0.9)", "rgba(27,45,46,0.86)"]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.offerBgImg}
          />
          <Pressable style={styles.modalClose} onPress={() => setOfferOpen(false)} accessibilityRole="button" accessibilityLabel="Luk">
            <Text style={styles.modalCloseText}>✕</Text>
          </Pressable>
          <Text style={styles.modalTitle}>{OFFER_MODAL.title}</Text>
          <Text style={styles.modalBody}>{OFFER_MODAL.body}</Text>
        </Pressable>
      </Pressable>
    </Modal>
    </>
  );
}

const DARK = "#0E0A16";
const GOLD = "#DADC9D";
const SLATE = "#1E3233";
const INK = "#1E3233";
const CLOUD = "#F5F3F8";
const GOLD_BORDER = "rgba(218,220,157,0.32)";

const CARD_SHADOW = { shadowColor: "#000", shadowOffset: { width: 0, height: 14 }, shadowOpacity: 0.45, shadowRadius: 22, elevation: 10 };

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
  /* 230/310, down from 280/360. The client asked for "1-2cm off the top" of
     the vote card: the copy and CTA sit at the bottom, so the height only ever
     bought empty stadium above them. ~50dp is about 1.3cm on a phone. */
  hero: { minHeight: 230, borderRadius: 22, overflow: "hidden", justifyContent: "flex-end", ...CARD_SHADOW },
  heroWide: { minHeight: 310 },
  heroImg: { ...StyleSheet.absoluteFillObject, width: "100%", height: "100%" },
  heroScrim: { ...StyleSheet.absoluteFillObject },
  heroBody: { padding: 18, gap: 14 },
  heroBodyWide: { padding: 28, gap: 20 },
  /* Every Anton style on this page sets a lineHeight below the font s natural
     1.505x, which iOS does not centre - it rides the glyphs up and slices their
     tops. That is why "STEM PAA" lost its ring and the caps were cut. The
     helper pushes them back down on iOS only and hands the space back, so the
     layout box and the website are unchanged. Raising lineHeight instead would
     move the design away from the site. */
  heroTitle: { fontFamily: "Anton", fontSize: 23, lineHeight: 27, letterSpacing: 0.3, color: CLOUD, textTransform: "uppercase", ...antonLineBox(23, 27) },
  heroTitleWide: { fontSize: 34, lineHeight: 38, letterSpacing: 0.4, ...antonLineBox(34, 38) },
  heroAccent: { color: GOLD },
  heroCta: { alignSelf: "flex-start", backgroundColor: GOLD, borderRadius: 999, paddingVertical: 13, paddingHorizontal: 28 },
  heroCtaText: { fontFamily: "Anton", fontSize: 15, letterSpacing: 1, color: INK },

  // Book card
  bookWrap: { position: "relative", marginBottom: 32 },
  book: { flexDirection: "row", alignItems: "center", gap: 14, backgroundColor: GOLD, borderRadius: 22, padding: 18, ...CARD_SHADOW },
  bookIcon: { width: 88, alignItems: "center", justifyContent: "center" },
  bookIconWide: { width: 132 },
  bookBody: { flex: 1, gap: 6 },
  bookTitle: { fontFamily: "Anton", fontSize: 21, lineHeight: 23, letterSpacing: 0.3, color: INK, textTransform: "uppercase", ...antonLineBox(21, 23) },
  bookTitleWide: { fontSize: 26, lineHeight: 28, ...antonLineBox(26, 28) },
  bookSub: { fontFamily: "Anton", fontSize: 14, lineHeight: 18, letterSpacing: 0.2, color: INK, textTransform: "uppercase", ...antonLineBox(14, 18) },
  bookSubWide: { fontSize: 18, lineHeight: 22, ...antonLineBox(18, 22) },
  arrowBadge: {
    position: "absolute",
    bottom: -24,
    left: "50%",
    marginLeft: -24,
    width: 48,
    height: 48,
    borderRadius: 999,
    backgroundColor: "#0E0A16",
    borderWidth: 3,
    borderColor: GOLD,
    alignItems: "center",
    justifyContent: "center",
    zIndex: 3,
  },

  // Jersey offer
  offer: {
    position: "relative",
    overflow: "hidden",
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
    backgroundColor: SLATE,
    borderWidth: 1,
    borderColor: GOLD_BORDER,
    borderRadius: 22,
    padding: 14,
    ...CARD_SHADOW,
  },
  offerBgImg: { ...StyleSheet.absoluteFillObject, width: "100%", height: "100%" },
  // Slideshow box stretches to the text-block height; the image absolute-fills it.
  offerPhoto: { width: 120, alignSelf: "stretch", minHeight: 120, borderRadius: 12, overflow: "hidden", backgroundColor: "#0E0A16" },
  offerPhotoWide: { width: 150, borderRadius: 14 },
  slideImg: { ...StyleSheet.absoluteFillObject },
  offerBody: { flex: 1, gap: 6 },
  offerTitle: { fontFamily: "Anton", fontSize: 24, lineHeight: 28, letterSpacing: 0.3, color: GOLD, textTransform: "uppercase", ...antonLineBox(24, 28) },
  offerTitleWide: { fontSize: 32, lineHeight: 36, letterSpacing: 0.5, ...antonLineBox(32, 36) },
  offerSub: { fontFamily: "InterSemiBold", fontSize: 14, lineHeight: 20, color: CLOUD, textTransform: "uppercase" },
  offerStrong: { fontFamily: "Anton", color: GOLD, fontSize: 16 },
  offerJersey: { width: 72, height: 118, borderRadius: 10 },
  offerJerseyWide: { width: 90, height: 150, borderRadius: 12 },

  // Offer description modal
  modalBackdrop: { flex: 1, backgroundColor: "rgba(8,14,15,0.78)", alignItems: "center", justifyContent: "center", padding: 24 },
  modalCard: { position: "relative", overflow: "hidden", width: "100%", maxWidth: 420, backgroundColor: SLATE, borderWidth: 1, borderColor: GOLD_BORDER, borderRadius: 20, padding: 22, gap: 12 },
  modalCardWide: { maxWidth: 480, padding: 26 },
  modalClose: { position: "absolute", top: 12, right: 12, width: 32, height: 32, borderRadius: 999, alignItems: "center", justifyContent: "center", backgroundColor: "rgba(0,0,0,0.3)" },
  modalCloseText: { fontFamily: "InterSemiBold", fontSize: 15, color: CLOUD },
  modalTitle: { fontFamily: "Anton", fontSize: 24, lineHeight: 28, letterSpacing: 0.3, color: GOLD, textTransform: "uppercase", paddingRight: 28 },
  modalBody: { fontFamily: "Inter", fontSize: 15, lineHeight: 22, color: CLOUD },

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

  // Calendar illustration
  cal: { alignItems: "center" },
  calRings: { flexDirection: "row", gap: 14, marginBottom: -5, zIndex: 2 },
  calRing: { width: 5, height: 11, borderRadius: 3, backgroundColor: SLATE },
  calBody: { width: 76, height: 68, borderRadius: 13, borderWidth: 3, borderColor: SLATE, overflow: "hidden", backgroundColor: "transparent" },
  calBodyWide: { width: 112, height: 100, borderRadius: 16, borderWidth: 3.5 },
  calHeader: { height: 16, backgroundColor: SLATE },
  calHeaderWide: { height: 22 },
  calGrid: { flex: 1, flexDirection: "row", flexWrap: "wrap", padding: 7, gap: 5, alignContent: "flex-start" },
  calCell: { width: 10, height: 8, borderRadius: 2, backgroundColor: "rgba(30,50,51,0.4)" },
  calCellWide: { width: 16, height: 12, borderRadius: 3 },
  calCellActive: { backgroundColor: SLATE },
  tileLabel: {
    fontFamily: "Anton",
    fontSize: 21,
    lineHeight: 23,
    letterSpacing: 0.4,
    color: CLOUD,
    textTransform: "uppercase",
    textAlign: "center",
    zIndex: 2,
    ...antonLineBox(21, 23),
  },
  tileLabelWide: { fontSize: 26, lineHeight: 28, letterSpacing: 0.5, ...antonLineBox(26, 28) },
});
