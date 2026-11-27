import { ScrollView, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { StyleSheet } from "react-native-unistyles";
import { useContent } from "@/api/content";
// import { PressableText } from "@/components/text/PressableText"; // only used by the commented-out Purge control
// import { queryClient } from "@/api/client"; // only used by the commented-out Purge control
// import { persistor } from "@/redux/store"; // only used by the commented-out Purge control
import { NavBar } from "@/components/landing/NavBar";
import { NAVBAR_HEIGHT } from "@/components/landing/constants";
import { Hero } from "@/components/landing/Hero";
import { MemberBenefits } from "@/components/landing/MemberBenefits";
import { PodcastSection } from "@/components/landing/PodcastSection";
import { FixturesSection } from "@/components/landing/FixturesSection";
import { TravelSection } from "@/components/landing/TravelSection";
import { LandingFooter } from "@/components/landing/LandingFooter";
import { ScrollRevealProvider, useScrollRevealHost } from "@/components/landing/useScrollFade";

/**
 * The signed-out landing page, in the same section order as the website:
 * hero → member benefits → newest podcasts → Fixtures → Rejser → footer.
 *
 * It renders the same components the site does. Metro resolves `.native.tsx`
 * ahead of `.tsx` on iOS and Android and never on web, so `NavBar`, `Hero`,
 * `MemberBenefits`, `TravelSection` and `LandingFooter` resolve to native twins
 * here while the website keeps building from the originals — `PodcastSection`
 * and `FixturesSection` are shared outright, because they already render
 * correctly on both.
 *
 * The header is the one piece a browser gives away for free. `position: sticky`
 * has no native equivalent, so it sits outside the scroll view, absolutely
 * positioned above it, with the scroll content padded down by its height. The
 * result is the same: it stays put, and the mobile menu drops over the page.
 */
export default function WelcomeScreen() {
  const insets = useSafeAreaInsets();

  /* Prefetch, unchanged from the previous screen: warms the content cache so the
     home feed is already populated by the time someone signs in. */
  useContent();

  // Kept with the commented-out Purge control above.
  // const handlePurgeData = () => {
  //   queryClient.clear();
  //   persistor.purge();
  // };

  const headerHeight = insets.top + NAVBAR_HEIGHT;
  /* Feeds the sections' scroll-fade. The marketing pages get this from
     PageShell; welcome.tsx owns its own ScrollView, so it wires it here. */
  const reveal = useScrollRevealHost();

  return (
    <ScrollRevealProvider value={reveal.value}>
      <View style={styles.page}>
        <ScrollView
          style={styles.scroll}
          contentContainerStyle={{ paddingTop: headerHeight }}
          showsVerticalScrollIndicator={false}
          onScroll={reveal.onScroll}
          scrollEventThrottle={64}
          // The hero's ink scrim runs to the very bottom of the section; letting the
          // scroll view bounce past it would expose the page colour behind.
          bounces={false}
          overScrollMode="never"
        >
          <Hero />
          <MemberBenefits />
          <PodcastSection />
          <FixturesSection />
          <TravelSection />
          <LandingFooter />
          {/* Carries the footer's own background behind the home indicator rather
            than letting the page colour show through under it. */}
          <View style={[styles.safeAreaFill, { height: insets.bottom }]} />
        </ScrollView>

        <View style={styles.header} pointerEvents="box-none">
          <NavBar />
        </View>

        {/* Developer utility, removed from the screen entirely. It was already
            behind `__DEV__`, so a release build should never have shown it —
            seeing it means a development build was installed. Commenting it out
            means it cannot appear whichever variant is running. Uncomment to get
            it back while debugging. */}
        {/* {__DEV__ && (
          <PressableText onPress={handlePurgeData} style={[styles.purgeButton, { top: headerHeight + 8 }]}>
            Purge
          </PressableText>
        )} */}
      </View>
    </ScrollRevealProvider>
  );
}

const styles = StyleSheet.create({
  page: {
    flex: 1,
    backgroundColor: "#0D0013",
  },
  scroll: {
    flex: 1,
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
  purgeButton: {
    position: "absolute",
    right: 16,
    zIndex: 200,
    opacity: 0.5,
  },
});
