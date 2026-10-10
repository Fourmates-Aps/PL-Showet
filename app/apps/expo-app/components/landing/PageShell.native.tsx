import { ReactNode } from "react";
// eslint-disable-next-line no-restricted-imports -- mirrors the web PageShell, which styles RN primitives directly.
import { Image, ScrollView, Text, useWindowDimensions, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { StyleSheet } from "react-native-unistyles";
// import { router } from "expo-router"; — restore with the hero CTA below.
import { NavBar } from "@/components/landing/NavBar";
import { LandingFooter } from "@/components/landing/LandingFooter";
import { NAVBAR_HEIGHT } from "@/components/landing/constants";
import { webAsset } from "@/utils/webAsset";
import { antonLineBox } from "@/utils/antonLineBox";
import { ScrollRevealProvider, useScrollRevealHost } from "@/components/landing/useScrollFade";

/**
 * Native twin of `PageShell.tsx` — the chrome every public page shares.
 *
 * One structural difference from the web file: the header is rendered outside
 * the scroll view and absolutely positioned over it, because `position: sticky`
 * has no native equivalent. The scroll content is padded down by the header's
 * height so nothing hides underneath it, which is the same result the browser
 * produces. `<Head>` is dropped — it is a web-only concern.
 *
 * Everything else — the hero band, its type scale, the footer — is copied from
 * the web component unchanged.
 */

/* const goToPricing = () => router.push("/priser"); — restore with the hero CTA. */

interface PageShellProps {
  /** Kept for signature parity with the web shell; unused natively. */
  metaTitle?: string;
  metaDescription?: string;
  children: ReactNode;
}

export const PageShell = ({ children }: PageShellProps) => {
  const insets = useSafeAreaInsets();
  const headerHeight = insets.top + NAVBAR_HEIGHT;
  /* Drives the sections' scroll-fade, the native stand-in for the web shell's
     IntersectionObserver. Sections still appear without it — see the hook. */
  const reveal = useScrollRevealHost();

  return (
    <ScrollRevealProvider value={reveal.value}>
      <View style={styles.page}>
        <ScrollView
          style={styles.page}
          contentContainerStyle={[styles.content, { paddingTop: headerHeight }]}
          showsVerticalScrollIndicator={false}
          onScroll={reveal.onScroll}
          scrollEventThrottle={64}
        >
          {children}
          <LandingFooter />
          {/* Carries the footer's own background behind the home indicator. */}
          <View style={[styles.safeAreaFill, { height: insets.bottom }]} />
        </ScrollView>

        <View style={styles.header} pointerEvents="box-none">
          <NavBar />
        </View>
      </View>
    </ScrollRevealProvider>
  );
};

interface PageHeroProps {
  eyebrow?: string;
  /** Supports \n. */
  title: string;
  subtitle?: string;
  ctaLabel?: string;
  bgImage?: string;
  /** Hide the membership CTA (e.g. on the Podcasts page). */
  hideCta?: boolean;
}

/** Mobile-first hero band used at the top of every marketing page. */
export const PageHero = ({ eyebrow, title, subtitle, bgImage }: PageHeroProps) => {
  const { width } = useWindowDimensions();
  const isDesktop = width >= 900;

  return (
    <View style={styles.hero}>
      {!!bgImage && <Image source={{ uri: webAsset(bgImage) }} style={styles.heroBg} resizeMode="cover" />}
      {!!bgImage && <View style={styles.heroOverlay} />}
      <View style={styles.heroInner}>
        {!!eyebrow && <Text style={styles.eyebrow}>{eyebrow}</Text>}
        <Text style={[styles.title, isDesktop && styles.titleDesktop]}>{title}</Text>
        {!!subtitle && <Text style={styles.subtitle}>{subtitle}</Text>}
        {/* IAP disabled: the hero's call to action is gone for good. It was
            `{!hideCta && <Pressable onPress={goToPricing}>{ctaLabel}</Pressable>}`
            with `ctaLabel` defaulting to "BLIV MEDLEM" — so any page that
            forgot `hideCta` grew a membership button pointing at a pricing page
            the app no longer has. That is exactly how it reappeared on
            om-pl-showet and oplev-fixtures. Removing it here means a new page
            cannot bring it back by omission. `hideCta` and `ctaLabel` stay in
            the props so callers (and the website's PageShell.tsx) still
            type-check. */}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  page: {
    flex: 1,
    backgroundColor: "#0D0013",
  },
  content: {
    flexGrow: 1,
  },
  header: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    zIndex: 100,
  },
  safeAreaFill: {
    backgroundColor: "#0A0010",
  },
  hero: {
    position: "relative",
    overflow: "hidden",
    paddingVertical: 72,
    paddingHorizontal: 24,
    justifyContent: "center",
  },
  heroBg: {
    ...StyleSheet.absoluteFillObject,
  },
  heroOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: "rgba(13,0,19,0.82)",
  },
  heroInner: {
    position: "relative",
    zIndex: 2,
    /* The web file adds this gutter inside its centred column, and unistyles
       `_web` blocks are not breakpoint-scoped — so it applies at phone width too.
       Native has no centred column, so the gutter has to be stated explicitly or
       the content sits closer to the screen edge than it does on the site. */
    paddingHorizontal: 16,
  },
  eyebrow: {
    fontFamily: "InterBold",
    fontSize: 11,
    color: "#D0AE55",
    letterSpacing: 2,
    marginBottom: 16,
  },
  title: {
    fontFamily: "Anton",
    fontSize: 40,
    color: "#FAF9FB",
    lineHeight: 46,
    ...antonLineBox(40, 46, 18),
  },
  titleDesktop: {
    fontSize: 58,
    lineHeight: 64,
  },
  subtitle: {
    fontFamily: "Inter",
    fontSize: 16,
    color: "rgba(250,249,251,0.6)",
    lineHeight: 27,
    marginBottom: 32,
    maxWidth: 520,
  },
  cta: {
    backgroundColor: "#D0AE55",
    borderRadius: 3,
    paddingVertical: 14,
    paddingHorizontal: 26,
    alignSelf: "flex-start",
  },
  ctaText: {
    fontFamily: "InterBold",
    fontSize: 12,
    color: "#0D0013",
    letterSpacing: 1,
    textTransform: "uppercase",
  },
});
