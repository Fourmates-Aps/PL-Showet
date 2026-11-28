import { useEffect, useRef, useState } from "react";
// eslint-disable-next-line no-restricted-imports -- partner page styles RN primitives directly (matches sibling web screens).
import { Animated, Image, Linking, Modal, Pressable, ScrollView, Text, useWindowDimensions, View } from "react-native";
import { StyleSheet } from "react-native-unistyles";
import { LinearGradient } from "expo-linear-gradient";
import { router } from "expo-router";
import { IconArrowDown } from "@tabler/icons-react-native";
import { webAsset } from "@/utils/webAsset";

// Destinations to wire once hairplant provides them (booking, vote, sub-pages).
const LINKS = {
  vote: "/hairplant/player-of-the-week", // "Stem nu" → player of the week vote
  book: "", // "Book en tid" → hairplant booking flow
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

// Crossfading before/after slideshow — one combined photo at a time (rotates 5s).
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
      opacities.map((v, idx) => Animated.timing(v, { toValue: idx === i ? 1 : 0, duration: 700, useNativeDriver: false })),
    ).start();
  }, [i, opacities]);
  return (
    <>
      {photos.map((p, idx) => (
        <Animated.Image key={p} source={{ uri: webAsset(p) }} style={[styles.slideImg, { opacity: opacities[idx] }] as never} resizeMode="cover" />
      ))}
    </>
  );
};

const openHref = (href: string) => {
  if (!href) return;
  if (href.startsWith("/")) router.push(href as never);
  else Linking.openURL(href);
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

// hairplant's booking widget (loads once, binds to [data-hairplant-booking]).
const HAIRPLANT_EMBED = "https://hairplant.dk/embed.js?v=1";

export default function Hairplant() {
  const { width } = useWindowDimensions();
  const isWide = width >= DESKTOP;
  // Hidden <button> the widget binds to; tapping the BOOK card clicks it → popup opens.
  const bookingRef = useRef<HTMLButtonElement | null>(null);
  const [offerOpen, setOfferOpen] = useState(false);

  useEffect(() => {
    if (document.querySelector(`script[src="${HAIRPLANT_EMBED}"]`)) return;
    const s = document.createElement("script");
    s.src = HAIRPLANT_EMBED;
    s.async = true;
    document.body.appendChild(s);
  }, []);

  return (
    <>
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
          <View style={styles.heroBg} />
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

        {/* hairplant booking widget trigger (hidden; the card clicks it) */}
        <button
          ref={bookingRef}
          data-hairplant-booking=""
          data-partner="pl-showet"
          data-mode="popup"
          aria-hidden
          tabIndex={-1}
          style={{ position: "absolute", width: 1, height: 1, padding: 0, border: 0, opacity: 0, overflow: "hidden", pointerEvents: "none" }}
        />

        {/* Book a time (cream) */}
        <View style={styles.bookWrap}>
          <Pressable style={styles.book} onPress={() => bookingRef.current?.click()} accessibilityRole="button">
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

        {/* Jersey offer (forest) — classic PL jerseys blended into the teal bg. Whole card opens the info modal. */}
        <Pressable style={styles.offer} onPress={() => setOfferOpen(true)} accessibilityRole="button" accessibilityLabel="Se mere om tilbuddet">
          <View style={styles.offerBg} />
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
            <Image source={{ uri: webAsset(IMG.karinger) }} style={styles.tileImg} resizeMode="cover" />
            <View style={styles.tileScrim} />
            <Text style={[styles.tileLabel, isWide && styles.tileLabelWide]}>KÅRINGER</Text>
          </Pressable>
          <Pressable style={styles.tile} onPress={() => openHref(LINKS.om)} accessibilityRole="button">
            <Image source={{ uri: webAsset(IMG.om) }} style={styles.tileImg} resizeMode="cover" />
            <View style={styles.tileScrim} />
            <Text style={[styles.tileLabel, isWide && styles.tileLabelWide]}>OM{"\n"}HAIRPLANT</Text>
          </Pressable>
        </View>
      </View>
    </ScrollView>

    <Modal visible={offerOpen} transparent animationType="fade" onRequestClose={() => setOfferOpen(false)}>
      <Pressable style={styles.modalBackdrop} onPress={() => setOfferOpen(false)}>
        <Pressable style={[styles.modalCard, isWide && styles.modalCardWide]} onPress={() => {}}>
          <View style={styles.offerBg} />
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
  /* 230/310, down from 280/360 — see the native twin. The text and CTA are
     bottom-aligned, so the removed height was empty image above them. */
  hero: {
    minHeight: 230,
    borderRadius: 22,
    overflow: "hidden",
    justifyContent: "flex-end",
    _web: { cursor: "pointer" as never, boxShadow: "0 20px 46px -20px rgba(0,0,0,0.85)" as never },
  },
  heroWide: { minHeight: 310 },
  heroImg: { ...StyleSheet.absoluteFillObject, width: "100%", height: "100%" },
  // Stadium blended into the hairplant teal (same technique as the home banner):
  // a strong teal wash + a left-dark gradient over the photo, so the text reads.
  heroBg: {
    ...StyleSheet.absoluteFillObject,
    _web: {
      backgroundImage:
        `linear-gradient(90deg, rgba(13,24,25,0.86) 0%, rgba(16,30,31,0.28) 58%, rgba(20,38,39,0.08) 100%), linear-gradient(180deg, rgba(31,54,51,0.46) 0%, rgba(14,26,27,0.68) 100%), url("${IMG.hero}")` as never,
      backgroundSize: "auto, auto, cover" as never,
      backgroundPosition: "center, center, center 35%" as never,
      backgroundRepeat: "no-repeat" as never,
    } as never,
  },
  heroScrim: { ...StyleSheet.absoluteFillObject },
  heroBody: { padding: 18, gap: 14 },
  heroBodyWide: { padding: 28, gap: 20 },
  heroTitle: { fontFamily: "Anton", fontSize: 23, lineHeight: 27, letterSpacing: 0.3, color: CLOUD, textTransform: "uppercase" },
  heroTitleWide: { fontSize: 34, lineHeight: 38, letterSpacing: 0.4 },
  heroAccent: { color: GOLD },
  heroCta: { alignSelf: "flex-start", backgroundColor: GOLD, borderRadius: 999, paddingVertical: 13, paddingHorizontal: 28 },
  heroCtaText: { fontFamily: "Anton", fontSize: 15, letterSpacing: 1, color: INK },

  // Book card
  bookWrap: { position: "relative", marginBottom: 32 },
  book: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
    backgroundColor: GOLD,
    borderRadius: 22,
    padding: 18,
    _web: { cursor: "pointer" as never, boxShadow: "0 18px 40px -22px rgba(0,0,0,0.7)" as never },
  },
  bookIcon: { width: 88, alignItems: "center", justifyContent: "center" },
  bookIconWide: { width: 132 },
  bookBody: { flex: 1, gap: 6 },
  bookTitle: { fontFamily: "Anton", fontSize: 21, lineHeight: 23, letterSpacing: 0.3, color: INK, textTransform: "uppercase" },
  bookTitleWide: { fontSize: 26, lineHeight: 28 },
  bookSub: { fontFamily: "Anton", fontSize: 14, lineHeight: 18, letterSpacing: 0.2, color: INK, textTransform: "uppercase" },
  bookSubWide: { fontSize: 18, lineHeight: 22 },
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
    _web: { boxShadow: "0 18px 40px -22px rgba(0,0,0,0.7)" as never, cursor: "pointer" as never },
  },
  // Classic PL jerseys blended into the teal — strong on the left (photo/text),
  // lighter on the right so the shirts show through.
  offerBg: {
    ...StyleSheet.absoluteFillObject,
    _web: {
      backgroundImage:
        'linear-gradient(90deg, rgba(27,45,46,0.94) 0%, rgba(27,45,46,0.82) 48%, rgba(27,45,46,0.58) 100%), url("/images/hairplant/jerseys-offer.webp")' as never,
      backgroundSize: "auto, cover" as never,
      backgroundPosition: "center, center" as never,
      backgroundRepeat: "no-repeat" as never,
    } as never,
  },
  // Slideshow box stretches to the text-block height; the image absolute-fills it.
  offerPhoto: {
    width: 120,
    alignSelf: "stretch",
    minHeight: 120,
    borderRadius: 12,
    overflow: "hidden",
    backgroundColor: "#0E0A16",
  },
  offerPhotoWide: { width: 150, borderRadius: 14 },
  slideImg: { ...StyleSheet.absoluteFillObject, width: "100%", height: "100%" },
  offerBody: { flex: 1, gap: 6 },
  offerTitle: { fontFamily: "Anton", fontSize: 24, lineHeight: 28, letterSpacing: 0.3, color: GOLD, textTransform: "uppercase" },
  offerTitleWide: { fontSize: 32, lineHeight: 36, letterSpacing: 0.5 },
  offerSub: { fontFamily: "InterSemiBold", fontSize: 14, lineHeight: 20, color: CLOUD, textTransform: "uppercase" },
  offerStrong: { fontFamily: "Anton", color: GOLD, fontSize: 16 },
  offerJersey: { width: 72, height: 118, borderRadius: 10 },
  offerJerseyWide: { width: 90, height: 150, borderRadius: 12 },

  // Offer description modal
  modalBackdrop: {
    flex: 1,
    backgroundColor: "rgba(8,14,15,0.78)",
    alignItems: "center",
    justifyContent: "center",
    padding: 24,
  },
  modalCard: {
    position: "relative",
    overflow: "hidden",
    width: "100%",
    maxWidth: 420,
    backgroundColor: SLATE,
    borderWidth: 1,
    borderColor: GOLD_BORDER,
    borderRadius: 20,
    padding: 22,
    gap: 12,
  },
  modalCardWide: { maxWidth: 480, padding: 26 },
  modalClose: {
    position: "absolute",
    top: 12,
    right: 12,
    width: 32,
    height: 32,
    borderRadius: 999,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "rgba(0,0,0,0.3)",
    _web: { cursor: "pointer" as never },
  },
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
    _web: { cursor: "pointer" as never, boxShadow: "0 16px 34px -20px rgba(0,0,0,0.75)" as never },
  },
  tileImg: { ...StyleSheet.absoluteFillObject, width: "100%", height: "100%" },
  tileScrim: {
    ...StyleSheet.absoluteFillObject,
    _web: { backgroundImage: "linear-gradient(180deg, rgba(26,47,46,0.4) 0%, rgba(16,30,31,0.68) 100%)" as never },
  },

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
  },
  tileLabelWide: { fontSize: 26, lineHeight: 28, letterSpacing: 0.5 },
});
