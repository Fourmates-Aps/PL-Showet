// eslint-disable-next-line no-restricted-imports -- mirrors the web Hero, which styles RN primitives directly.
import { Pressable, Text, useWindowDimensions, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { StyleSheet } from "react-native-unistyles";
import { LinearGradient } from "expo-linear-gradient";
import { Image } from "expo-image";
import { router } from "expo-router";
import { webAsset } from "@/utils/webAsset";
import { antonLineBox } from "@/utils/antonLineBox";
import { useRef } from "react";
import { useMountAnim } from "@/components/landing/useMountAnim";
import { ANNOUNCEMENT_HEIGHT, NAVBAR_HEIGHT } from "./constants";

/**
 * Native twin of `Hero.tsx` (see the note in `NavBar.native.tsx` for why these
 * exist). Three browser-only things are reproduced explicitly:
 *
 *   1. The bottom-heavy ink scrim, a CSS `linear-gradient` on the web, is drawn
 *      with `expo-linear-gradient` from the same five stops.
 *   2. `object-position: 50% 18%`, which biases the crop toward the hosts' faces,
 *      becomes `expo-image`'s `contentPosition` — its documented equivalent.
 *   3. `min-height: calc(100svh - 108px)` is measured from the window, minus the
 *      status-bar inset, so the same ~40px sliver of the next section peeks above
 *      the fold exactly as it does on the site.
 */

const HERO_BG = require("@/assets/images/welcome.jpg");

/** Nav + the announcement bar the site reserves space for. */
const CHROME_ALLOWANCE = NAVBAR_HEIGHT + ANNOUNCEMENT_HEIGHT;
const MIN_HERO_HEIGHT = 560;

/* Bottom → top, matching
   linear-gradient(to top, #0D0013 0%, #0D0013 16%, rgba(13,0,19,0.72) 44%,
                   rgba(13,0,19,0.28) 70%, rgba(13,0,19,0.18) 100%) */
const SCRIM_COLORS: readonly [string, string, ...string[]] = [
  "#0D0013",
  "#0D0013",
  "rgba(13,0,19,0.72)",
  "rgba(13,0,19,0.28)",
  "rgba(13,0,19,0.18)",
];
const SCRIM_LOCATIONS: readonly [number, number, ...number[]] = [0, 0.16, 0.44, 0.7, 1];

export const Hero = () => {
  const { width, height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const isDesktop = width >= 900;

  const heroHeight = Math.max(MIN_HERO_HEIGHT, height - insets.top - CHROME_ALLOWANCE);

  /* Staggered entrance, matching the web Hero. The same three refs serve both
     branches below — only one is mounted at a time. */
  const titleRef = useRef<any>(null);
  const subRef = useRef<any>(null);
  const ctaRef = useRef<any>(null);
  useMountAnim([titleRef, subRef, ctaRef], { y: 20, stagger: 0.12 });

  // ── Phones and tablets in portrait: matchday-poster hero ─────────────
  // The hosts photo IS the hero, full-bleed with content anchored to the bottom
  // over a strong ink gradient — faces stay clear up top, text reads on the dark
  // base.
  if (!isDesktop) {
    return (
      <View style={[styles.container, { height: heroHeight }]}>
        <View style={styles.bgColor} />
        <Image
          source={{ uri: webAsset("/images/app/pls-hosts.png") }}
          style={styles.posterImg}
          contentFit="cover"
          contentPosition={{ left: "50%", top: "18%" }}
          transition={200}
        />
        <LinearGradient
          colors={SCRIM_COLORS}
          locations={SCRIM_LOCATIONS}
          start={{ x: 0.5, y: 1 }}
          end={{ x: 0.5, y: 0 }}
          style={styles.posterScrim}
        />

        <View style={styles.posterContent}>
          <Text ref={titleRef} style={styles.posterHeadline}>
            Velkommen til det danske <Text style={styles.headlineGold}>Premier League-klubhus!</Text>
          </Text>

          <Text ref={subRef} style={styles.posterSub}>
            Ugentlige analyser på lyd &amp; video, fanperspektiver, events &amp; meget mere — samlet ét sted.
          </Text>

          <View ref={ctaRef} style={styles.posterCtaCol}>
            {/* IAP disabled: "Bliv medlem" removed, so Log ind takes the full
                width instead of half. `Hero.tsx` (the site) is untouched. */}
            <View style={styles.posterCtaRow}>
              {/* <Pressable style={[styles.posterPrimaryBtn, styles.posterCtaHalf]} onPress={() => router.push("/priser")}>
                <Text style={styles.primaryBtnText}>Bliv medlem</Text>
              </Pressable> */}
              {/* `posterCtaHalf` is `flex: 1` — as the only child of the row it
                  now fills the full width, matching "Spil Fixtures gratis"
                  below. Without it the button sized to its label. */}
              <Pressable style={[styles.posterPrimaryBtn, styles.posterCtaHalf]} onPress={() => router.push("/auth")}>
                <Text style={styles.primaryBtnText}>Log ind</Text>
              </Pressable>
            </View>
            <Pressable style={styles.posterGhostBtn} onPress={() => router.push("/auth")}>
              <Text style={styles.ghostBtnText}>Spil Fixtures gratis</Text>
            </Pressable>
          </View>
        </View>
      </View>
    );
  }

  // ── Large tablets: split layout (text left, full-height photo right) ──
  return (
    <View style={[styles.container, styles.containerDesktop, { height: heroHeight }]}>
      <View style={styles.bgColor} />
      <Image source={HERO_BG} style={styles.bgTexture} contentFit="cover" />
      <View style={styles.bgOverlay} />

      <View style={[styles.layout, styles.layoutDesktop]}>
        <View style={[styles.leftCol, styles.leftColDesktop]}>
          <Text ref={titleRef} style={[styles.headline, styles.headlineDesktop]}>
            Velkommen til det danske <Text style={styles.headlineGold}>Premier League-klubhus!</Text>
          </Text>

          <Text ref={subRef} style={[styles.sub, styles.subDesktop]}>
            PL Showet er for dig, der lever og ånder for engelsk fodbold. Vi giver dig ugentlige analyser på lyd &amp; video, fanperspektiver,
            underholdning, events &amp; meget mere. Få adgang til det hele, som medlem!
          </Text>

          {/* IAP disabled: "Bliv medlem" removed here too. */}
          <View ref={ctaRef} style={[styles.ctaRow, styles.ctaRowDesktop]}>
            {/* <Pressable style={styles.primaryBtn} onPress={() => router.push("/priser")}>
              <Text style={styles.primaryBtnText}>Bliv medlem</Text>
            </Pressable> */}
            <Pressable style={styles.ghostBtn} onPress={() => router.push("/auth")}>
              <Text style={styles.ghostBtnText}>Spil Fixtures gratis</Text>
            </Pressable>
          </View>
        </View>

        <View style={styles.rightCol}>
          <Image source={{ uri: webAsset("/images/app/pls-hosts.png") }} style={styles.rightImg} contentFit="cover" transition={200} />
          <LinearGradient
            colors={["#0D0013", "rgba(13,0,19,0.5)", "transparent"]}
            locations={[0, 0.6, 1]}
            start={{ x: 0, y: 0.5 }}
            end={{ x: 1, y: 0.5 }}
            style={styles.rightFade}
          />
        </View>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    position: "relative",
    overflow: "hidden",
    backgroundColor: "#0D0013",
  },
  containerDesktop: {},
  bgColor: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: "#0D0013",
  },
  bgTexture: {
    ...StyleSheet.absoluteFillObject,
    opacity: 0.08,
  },
  bgOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: "rgba(13,0,19,0.6)",
  },

  // ── Layout ──────────────────────────────────────────
  layout: {
    position: "relative",
    zIndex: 2,
    flexDirection: "column",
    paddingHorizontal: 28,
    paddingTop: 48,
    paddingBottom: 32,
    justifyContent: "center",
  },
  layoutDesktop: {
    flex: 1,
    flexDirection: "row",
    alignItems: "stretch",
    paddingHorizontal: 0,
    paddingTop: 0,
    paddingBottom: 0,
  },

  leftCol: {
    justifyContent: "center",
  },
  leftColDesktop: {
    width: "52%",
    flexShrink: 0,
    paddingLeft: "7%",
    paddingRight: 48,
    paddingTop: 80,
    paddingBottom: 80,
  },

  // ── Headline ─────────────────────────────────────────
  headline: {
    fontFamily: "Anton",
    fontSize: 30,
    color: "#FAF9FB",
    lineHeight: 36,
    ...antonLineBox(30, 36),
    letterSpacing: -0.3,
  },
  headlineDesktop: {
    fontSize: 46,
    lineHeight: 52,
    letterSpacing: -0.8,
  },
  headlineGold: {
    color: "#D0AE55",
  },

  // ── Sub ──────────────────────────────────────────────
  sub: {
    fontFamily: "Inter",
    fontSize: 15,
    color: "rgba(250,249,251,0.55)",
    lineHeight: 26,
    marginTop: 22,
    marginBottom: 36,
    maxWidth: 480,
  },
  subDesktop: {
    fontSize: 16,
    lineHeight: 28,
  },

  // ── CTA ──────────────────────────────────────────────
  ctaRow: {
    flexDirection: "column",
    gap: 12,
    alignSelf: "flex-start",
  },
  ctaRowDesktop: {
    flexDirection: "row",
    gap: 14,
    alignItems: "center",
  },
  primaryBtn: {
    backgroundColor: "#D0AE55",
    borderRadius: 3,
    paddingVertical: 14,
    paddingHorizontal: 28,
    alignItems: "center",
  },
  primaryBtnText: {
    fontFamily: "InterSemiBold",
    fontSize: 13,
    color: "#0D0013",
    letterSpacing: 1,
    textTransform: "uppercase",
  },
  ghostBtn: {
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.28)",
    borderRadius: 3,
    paddingVertical: 14,
    paddingHorizontal: 28,
    alignItems: "center",
  },
  ghostBtnText: {
    fontFamily: "InterSemiBold",
    fontSize: 13,
    color: "rgba(250,249,251,0.65)",
    letterSpacing: 0.5,
    textTransform: "uppercase",
  },

  // ── Right column: full-height photo ──────────────────
  rightCol: {
    flex: 1,
    position: "relative",
    overflow: "hidden",
  },
  rightImg: {
    ...StyleSheet.absoluteFillObject,
  },
  rightFade: {
    position: "absolute",
    top: 0,
    left: 0,
    bottom: 0,
    width: "45%",
  },

  // ── Mobile: matchday-poster hero ─────────────────────
  posterImg: {
    ...StyleSheet.absoluteFillObject,
  },
  posterScrim: {
    ...StyleSheet.absoluteFillObject,
  },
  posterContent: {
    position: "relative",
    zIndex: 2,
    flex: 1,
    justifyContent: "flex-end",
    paddingHorizontal: 24,
    paddingTop: 40,
    paddingBottom: 34,
  },
  posterHeadline: {
    fontFamily: "Anton",
    fontSize: 29,
    lineHeight: 33,
    ...antonLineBox(29, 33),
    color: "#FAF9FB",
    letterSpacing: -0.4,
  },
  posterSub: {
    fontFamily: "Inter",
    fontSize: 13,
    lineHeight: 20,
    color: "rgba(250,249,251,0.72)",
    marginTop: 12,
    marginBottom: 22,
    maxWidth: 460,
  },
  posterCtaCol: {
    gap: 10,
  },
  posterCtaRow: {
    flexDirection: "row",
    gap: 10,
  },
  posterCtaHalf: {
    flex: 1,
  },
  posterPrimaryBtn: {
    backgroundColor: "#D0AE55",
    borderRadius: 4,
    paddingVertical: 13,
    alignItems: "center",
  },
  posterGhostBtn: {
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.3)",
    borderRadius: 4,
    paddingVertical: 12,
    alignItems: "center",
    backgroundColor: "rgba(255,255,255,0.05)",
  },
});
