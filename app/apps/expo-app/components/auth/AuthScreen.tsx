import { ReactNode } from "react";
// eslint-disable-next-line no-restricted-imports -- web-only brand panel uses RN primitives + Text directly, like the landing screens.
import { Image, ScrollView, Text, useWindowDimensions, View } from "react-native";
import { StyleSheet } from "react-native-unistyles";
import { LinearGradient } from "expo-linear-gradient";
import { BottomOverlay } from "@/components/BottomOverlay";
import { Screen } from "@/components/Screen";
import { isWeb } from "@/utils/isIOS";
import { webAsset } from "@/utils/webAsset";
import "./autofillFix";

/**
 * Shared shell for the auth funnel.
 *
 * Native: the same branded ground the web branch paints — the identical three
 * gradient stops and the crest-and-wordmark mark above the form — over the app's
 * sheet pattern, with content anchored to the top and the primary action pinned
 * to the bottom within thumb reach. Only the paint changed: the scroll view, its
 * keyboard handling and the pinned action are the ones this screen always used.
 *
 * Web: a full-bleed branded page matching the landing's dark, gold-accented
 * clubhouse look. Mobile-first — a single centred form column on a dark gradient
 * with a compact brand mark on top. From ~900px up, a brand hero panel (crest,
 * wordmark, tagline over a darkened photo) fills the space beside the form so the
 * screen reads as one composed unit instead of a form floating in a void.
 */
interface AuthScreenProps {
  children: ReactNode;
  /** Primary action(s) for the screen — typically the submit button. */
  action: ReactNode;
  scrollEnabled?: boolean;
}

const CREST = "/images/pllogo.png";
const BRAND_IMAGE = "/images/app/become-member-2.jpg";
const TAGLINE = "Danmarks hyggeligste Premier League-klubhus — for dig, der lever og ånder for engelsk fodbold.";

export const AuthScreen = ({ children, action, scrollEnabled = true }: AuthScreenProps) => {
  const { width } = useWindowDimensions();

  if (isWeb) {
    const isDesktop = width >= 900;

    return (
      <View style={styles.webRoot}>
        {isDesktop && (
          <View style={styles.brandPanel}>
            <Image source={{ uri: BRAND_IMAGE }} style={styles.brandImg} resizeMode="cover" />
            <View style={styles.brandScrim} />
            <View style={styles.brandContent}>
              <View style={styles.brandMark}>
                <Image source={{ uri: CREST }} style={styles.brandCrest} resizeMode="contain" />
                <Text style={styles.brandWordmark}>PL SHOWET</Text>
              </View>
              <Text style={styles.brandTitle}>Velkommen i klubhuset.</Text>
              <Text style={styles.brandTagline}>{TAGLINE}</Text>
            </View>
          </View>
        )}

        <ScrollView
          style={styles.formScroll}
          contentContainerStyle={[styles.formContent, isDesktop && styles.formContentDesktop]}
          keyboardShouldPersistTaps="handled"
        >
          <View style={styles.card}>
            {!isDesktop && (
              <View style={styles.mobileBrand}>
                <Image source={{ uri: CREST }} style={styles.mobileCrest} resizeMode="contain" />
                <Text style={styles.mobileWordmark}>PL SHOWET</Text>
              </View>
            )}
            {children}
            <View style={styles.actions}>{action}</View>
          </View>
        </ScrollView>
      </View>
    );
  }

  return (
    <View style={styles.nativeRoot}>
      <LinearGradient
        colors={GROUND_COLORS}
        locations={GROUND_LOCATIONS}
        start={{ x: 0.2, y: 0 }}
        end={{ x: 0.8, y: 1 }}
        style={StyleSheet.absoluteFillObject}
      />

      {/* Transparent so the gradient above shows through; `BottomOverlay` is
          given the gradient's end colour so the pinned bar sits flush with it. */}
      <Screen variant="modal" backgroundColor="transparent" scrollEnabled={scrollEnabled} keyboardShouldPersistTaps="handled">
        <View style={styles.mobileBrand}>
          <Image source={{ uri: webAsset(CREST) }} style={styles.mobileCrest} resizeMode="contain" />
          <Text style={styles.mobileWordmark}>PL SHOWET</Text>
        </View>

        {children}

        <BottomOverlay backgroundColor={GROUND_FOOT}>{action}</BottomOverlay>
      </Screen>
    </View>
  );
};

const CLOUD = "#FAF9FB";
const GOLD = "#F2C94C";

/* The web branch's `linear-gradient(150deg, #1c0a26 0%, #12001a 55%, #0d0013 100%)`,
   drawn with the same three stops so both platforms read identically. */
const GROUND_COLORS: readonly [string, string, ...string[]] = ["#1c0a26", "#12001a", "#0d0013"];
const GROUND_LOCATIONS: readonly [number, number, ...number[]] = [0, 0.55, 1];
const GROUND_FOOT = "#0d0013";

const styles = StyleSheet.create((theme) => ({
  nativeRoot: {
    flex: 1,
    backgroundColor: GROUND_FOOT,
  },
  webRoot: {
    flex: 1,
    flexDirection: "row",
    _web: {
      minHeight: "100vh" as unknown as number,
      background: "linear-gradient(150deg, #1c0a26 0%, #12001a 55%, #0d0013 100%)" as unknown as undefined,
    },
  },

  // ── Desktop brand hero panel ──────────────────────────────────────────────
  brandPanel: {
    position: "relative",
    overflow: "hidden",
    borderRightWidth: 1,
    borderRightColor: "rgba(255,255,255,0.06)",
    _web: {
      flexBasis: "44%" as unknown as number,
      maxWidth: 640,
      minWidth: 380,
    },
  },
  brandImg: {
    ...StyleSheet.absoluteFillObject,
    opacity: 0.34,
  },
  brandScrim: {
    ...StyleSheet.absoluteFillObject,
    _web: {
      background: "linear-gradient(155deg, rgba(28,10,38,0.55) 0%, rgba(13,0,19,0.9) 70%, rgba(13,0,19,0.97) 100%)" as unknown as undefined,
    },
  },
  brandContent: {
    flex: 1,
    justifyContent: "flex-end",
    padding: 48,
    gap: 16,
  },
  brandMark: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    marginBottom: 8,
  },
  brandCrest: {
    width: 52,
    height: 52,
  },
  brandWordmark: {
    fontFamily: theme.font.family.Anton,
    fontSize: 22,
    letterSpacing: 1,
    color: CLOUD,
    textTransform: "uppercase",
  },
  brandTitle: {
    fontFamily: theme.font.family.Anton,
    fontSize: 40,
    lineHeight: 44,
    letterSpacing: 0.5,
    color: CLOUD,
    textTransform: "uppercase",
    maxWidth: 460,
  },
  brandTagline: {
    fontFamily: theme.font.family.Inter,
    fontSize: 16,
    lineHeight: 25,
    color: "rgba(250,249,251,0.7)",
    maxWidth: 420,
  },

  // ── Form column ───────────────────────────────────────────────────────────
  formScroll: {
    flex: 1,
    _web: { background: "transparent" as unknown as undefined },
  },
  formContent: {
    flexGrow: 1,
    alignItems: "center",
    justifyContent: "flex-start",
    paddingHorizontal: theme.spacing.page.horizontal,
    paddingTop: theme.spacing.core[300],
    paddingBottom: theme.spacing.core[300],
  },
  formContentDesktop: {
    // Now that the brand panel fills the width, the form can centre vertically.
    justifyContent: "center",
    paddingHorizontal: theme.spacing.core[400],
  },
  card: {
    width: "100%",
    maxWidth: 420,
  },
  actions: {
    marginTop: theme.spacing.core[300],
    width: "100%",
  },

  // ── Mobile brand mark (above the form) ────────────────────────────────────
  mobileBrand: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    marginBottom: theme.spacing.core[250],
  },
  mobileCrest: {
    width: 34,
    height: 34,
  },
  mobileWordmark: {
    fontFamily: theme.font.family.Anton,
    fontSize: 17,
    letterSpacing: 0.8,
    color: GOLD,
    textTransform: "uppercase",
  },
}));
