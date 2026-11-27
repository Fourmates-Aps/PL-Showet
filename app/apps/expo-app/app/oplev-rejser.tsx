// eslint-disable-next-line no-restricted-imports -- mirrors the web page, which styles RN primitives directly.
import { Image, Pressable, Text, useWindowDimensions, View } from "react-native";
import { StyleSheet } from "react-native-unistyles";
import { router } from "expo-router";
import { PageShell } from "@/components/landing/PageShell";
import { PartnerLogo } from "@/components/landing/PartnerLogo.native";
import { TravelTrips } from "@/components/travel/TravelTrips";
import { GroupTripBar } from "@/components/travel/GroupTripBar";
import { antonLineBox } from "@/utils/antonLineBox";

/**
 * Native twin of `oplev-rejser.web.tsx`.
 *
 * The page has its own hero rather than the shared `PageHero`, so it passes that
 * hero in as `PageShell` children — which still supplies the pinned header and
 * the footer. The trips list is `TravelTrips`, the same live, API-backed
 * component the signed-in Rejser tab uses, so a logged-out visitor sees the real
 * feed with the member price locked, exactly as on the site.
 */

const BG = require("@/assets/images/app/on-tour.jpg");
const TRAVELSENSE = require("@/assets/images/app/sponsors/travelsense.png");

const goToAuth = () => router.push("/auth");
/* const goToPricing = () => router.push("/priser"); — restore with the CTA below. */

// Each logo carries its own width/height (matched to its real crop) — the source
// files have very different aspect ratios.
const PARTNERS: { name: string; logo: string; width: number; height: number }[] = [
  { name: "Power", logo: "/images/app/sponsors/power.png", width: 122, height: 36 },
  { name: "The Old Irish Pub", logo: "/images/app/sponsors/Shop-designs.png", width: 92, height: 49 },
  { name: "Travel Sense", logo: "/images/app/sponsors/travelsense.png", width: 140, height: 26 },
  { name: "Din Hjemmebane", logo: "/images/app/sponsors/dinhjemmebane.png", width: 96, height: 38 },
  { name: "Telmore", logo: "/images/app/sponsors/telmore.svg", width: 160, height: 20 },
];

const Hero = () => {
  const { width } = useWindowDimensions();
  const isDesktop = width >= 900;

  return (
    <View style={styles.hero}>
      <Image source={BG} style={styles.heroBg} resizeMode="cover" />
      <View style={styles.heroOverlay} />

      <View style={styles.heroInner}>
        <Text style={styles.heroKicker}>MEDLEMSFORDELE · REJSER</Text>
        <Text style={[styles.heroHeading, isDesktop && styles.heroHeadingDesktop]}>{"REJSER TIL\nPREMIER LEAGUE"}</Text>
        <Text style={styles.heroSub}>
          Oplev magien live på Englands største stadioner. Som medlem af PL Showet får du eksklusive fordele på rejser gennem Travel Sense.
        </Text>
        {/* IAP disabled: the "BLIV MEDLEM" button is gone. It pushed /priser,
            which is now a backstop that bounces straight back, so the button
            only ever flickered. "SÅDAN FÅR DU RABAT" takes the full row and
            still explains how the member price works. */}
        <View style={styles.heroBtnRow}>
          <Pressable style={styles.ghostBtn} onPress={goToAuth}>
            <Text style={styles.ghostBtnText}>SÅDAN FÅR DU RABAT</Text>
          </Pressable>
        </View>
      </View>
    </View>
  );
};

// Rendered right beneath the hero — the live, API-backed trips list (club-coloured
// cards + normal/member price + league/team filters), shared with the logged-in tab.
const TravelDeals = () => {
  const { width } = useWindowDimensions();
  const isDesktop = width >= 900;

  return (
    <View style={[styles.section, !isDesktop && styles.sectionMobile]}>
      <View style={styles.sectionInner}>
        <Text style={styles.sectionKicker}>KOMMENDE REJSER</Text>
        <Text style={[styles.sectionHeading, isDesktop && styles.sectionHeadingDesktop]}>BOOK DIN NÆSTE FODBOLDREJSE</Text>
        <Text style={styles.sectionSub}>Live rejser fra vores partner Travel Sense — filtrér efter liga eller hold og book direkte her.</Text>

        <GroupTripBar style={styles.groupTripBar} />

        {/* The locked MEDLEMSPRIS box used to open the pricing page. There is
            none in the app any more, so tapping it does nothing — the lock chip
            already says the price is members-only, and the regular price beside
            it still books through Travel Sense for everyone. */}
        <TravelTrips isMember={false} isDesktop={isDesktop} onUpgrade={() => {}} />
      </View>
    </View>
  );
};

const PartnerBand = () => {
  const { width } = useWindowDimensions();
  const isDesktop = width >= 900;

  return (
    <View style={styles.partner}>
      <View style={[styles.partnerInner, isDesktop && styles.partnerInnerDesktop]}>
        <View style={styles.partnerLeft}>
          <Image source={TRAVELSENSE} style={styles.partnerLogoLg} resizeMode="contain" />
          <Text style={styles.partnerText}>
            Vi samarbejder med Travel Sense om at give dig de bedste priser og oplevelser på fodboldrejser til England.
          </Text>
          <View style={styles.discountBadge}>
            <Text style={styles.discountBadgeText}>OP TIL 10% RABAT SOM MEDLEM</Text>
          </View>
        </View>

        <View style={styles.partnerRight}>
          <Text style={styles.partnersLabel}>I SAMARBEJDE MED</Text>
          <View style={styles.partnersRow}>
            {PARTNERS.map((p) => (
              <PartnerLogo key={p.name} name={p.name} logo={p.logo} width={p.width} height={p.height} />
            ))}
          </View>
        </View>
      </View>
    </View>
  );
};

export default function OplevRejserPage() {
  return (
    <PageShell
      metaTitle="Rejser til Premier League — PL Showet"
      metaDescription="Rejs til Premier League med PL Showet. Som medlem får du op til 10% rabat gennem Travel Sense, sikrede kampbilletter, eksklusive medlemsrejser og stadionoplevelser."
    >
      <Hero />
      <TravelDeals />
      <PartnerBand />
    </PageShell>
  );
}

const styles = StyleSheet.create({
  // ── Hero ───────────────────────────────────────────────────────────────────
  hero: {
    position: "relative",
    overflow: "hidden",
    paddingVertical: 96,
    paddingHorizontal: 24,
    minHeight: 460,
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
    paddingHorizontal: 40,
  },
  heroKicker: {
    fontFamily: "InterSemiBold",
    fontSize: 11,
    color: "#D0AE55",
    letterSpacing: 2,
    marginBottom: 16,
  },
  heroHeading: {
    fontFamily: "Anton",
    fontSize: 40,
    color: "#FAF9FB",
    lineHeight: 46,
    ...antonLineBox(40, 46, 20),
  },
  heroHeadingDesktop: {
    fontSize: 60,
    lineHeight: 66,
  },
  heroSub: {
    fontFamily: "Inter",
    fontSize: 16,
    color: "rgba(250,249,251,0.6)",
    lineHeight: 27,
    marginBottom: 36,
    maxWidth: 480,
  },
  heroBtnRow: {
    flexDirection: "row",
    gap: 12,
    alignItems: "center",
    flexWrap: "wrap",
  },

  // ── Shared buttons ─────────────────────────────────────────────────────────
  primaryBtn: {
    backgroundColor: "#D0AE55",
    borderRadius: 3,
    paddingVertical: 14,
    paddingHorizontal: 26,
    alignSelf: "flex-start",
  },
  primaryBtnText: {
    fontFamily: "InterSemiBold",
    fontSize: 12,
    color: "#0D0013",
    letterSpacing: 1,
  },
  ghostBtn: {
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.25)",
    borderRadius: 3,
    paddingVertical: 14,
    paddingHorizontal: 26,
  },
  ghostBtnText: {
    fontFamily: "InterSemiBold",
    fontSize: 12,
    color: "rgba(250,249,251,0.7)",
    letterSpacing: 0.5,
  },

  // ── Trips section ──────────────────────────────────────────────────────────
  section: {
    backgroundColor: "#0D0013",
    paddingVertical: 80,
    paddingHorizontal: 24,
    borderTopWidth: 1,
    borderTopColor: "rgba(255,255,255,0.05)",
  },
  // Phones: drop the generous side padding so the trip cards read larger, and the
  // wider price boxes stop the member lock overlapping its label. Matches the
  // logged-in Rejser tab.
  sectionMobile: { paddingHorizontal: 0 },
  sectionInner: {
    /* The web file adds this gutter inside its centred column, and unistyles
       `_web` blocks are not breakpoint-scoped — so it applies at phone width too.
       Native has no centred column, so the gutter has to be stated explicitly or
       the content sits closer to the screen edge than it does on the site. */
    paddingHorizontal: 40,
  },
  sectionKicker: {
    fontFamily: "InterSemiBold",
    fontSize: 11,
    color: "#D0AE55",
    letterSpacing: 2,
    textAlign: "center",
    marginBottom: 14,
  },
  sectionHeading: {
    fontFamily: "Anton",
    fontSize: 30,
    color: "#FAF9FB",
    lineHeight: 38,
    textAlign: "center",
    ...antonLineBox(30, 38, 14),
  },
  sectionHeadingDesktop: {
    fontSize: 40,
    lineHeight: 48,
  },
  /* The heading block on this page is centred, so the bar is too. */
  groupTripBar: {
    alignSelf: "center",
    marginBottom: 32,
  },
  sectionSub: {
    fontFamily: "Inter",
    fontSize: 15,
    color: "rgba(250,249,251,0.5)",
    lineHeight: 25,
    textAlign: "center",
    maxWidth: 560,
    alignSelf: "center",
    marginBottom: 48,
  },

  // ── Partner band ───────────────────────────────────────────────────────────
  partner: {
    backgroundColor: "#130019",
    paddingVertical: 72,
    paddingHorizontal: 24,
    borderTopWidth: 1,
    borderTopColor: "rgba(255,255,255,0.05)",
  },
  partnerInner: {
    flexDirection: "column",
    gap: 40,
    /* The web file adds this gutter inside its centred column, and unistyles
       `_web` blocks are not breakpoint-scoped — so it applies at phone width too.
       Native has no centred column, so the gutter has to be stated explicitly or
       the content sits closer to the screen edge than it does on the site. */
    paddingHorizontal: 40,
  },
  partnerInnerDesktop: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 60,
  },
  partnerLeft: {},
  partnerLogoLg: {
    width: 220,
    height: 46,
    marginBottom: 16,
    alignSelf: "flex-start",
  },
  partnerText: {
    fontFamily: "Inter",
    fontSize: 15,
    color: "rgba(250,249,251,0.55)",
    lineHeight: 26,
    marginBottom: 22,
  },
  discountBadge: {
    backgroundColor: "#D0AE55",
    borderRadius: 3,
    paddingVertical: 10,
    paddingHorizontal: 16,
    alignSelf: "flex-start",
  },
  discountBadgeText: {
    fontFamily: "InterSemiBold",
    fontSize: 12,
    color: "#0D0013",
    letterSpacing: 0.5,
  },
  partnerRight: {
    gap: 18,
  },
  partnersLabel: {
    fontFamily: "InterSemiBold",
    fontSize: 10,
    color: "rgba(250,249,251,0.4)",
    letterSpacing: 2.5,
  },
  partnersRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    alignItems: "center",
    gap: 28,
  },
});
