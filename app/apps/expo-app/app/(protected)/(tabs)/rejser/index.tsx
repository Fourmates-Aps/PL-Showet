// eslint-disable-next-line no-restricted-imports -- matches the sibling web screen; this page styles RN primitives directly.
import { Image, Linking, Pressable, ScrollView, Text, useWindowDimensions, View } from "react-native";
import { StyleSheet } from "react-native-unistyles";
import { IconArrowRight, IconDiscount2 } from "@tabler/icons-react-native";
import { TravelTrips } from "@/components/travel/TravelTrips";
import { GroupTripBar } from "@/components/travel/GroupTripBar";
import { useIsMember } from "@/utils/useUserProfile";
// import { useSubscribe } from "@/services/subscription/useSubscribe"; — restore with the non-member CTA (see below)
import { track } from "@/tracking";
import { antonLineBox } from "@/utils/antonLineBox";

const DARK = "#0E0A16";
const PANEL = "#1C1625";
const GOLD = "#F2C94C";
const GRAY = "#9CA3AF";
const CLOUD = "#FAF9FB";
const BORDER = "rgba(255,255,255,0.08)";

const HERO_IMAGE = require("@/assets/images/app/on-tour.jpg");
const TRAVELSENSE_LOGO = require("@/assets/images/app/sponsors/travelsense.png");

const TRAVEL_SENSE_URL = "https://www.travelsense.dk/?partner=pl-showet";

const openTravelSense = (url?: string | null) => {
  track("REJSER_OPEN_TRAVEL_SENSE", { url: url ?? TRAVEL_SENSE_URL });
  Linking.openURL(url ?? TRAVEL_SENSE_URL);
};

const STEPS = [
  { number: "1", title: "Vær betalende medlem", desc: "Aktive PL Showet Premium-medlemmer får medlemsprisen på alle rejser." },
  { number: "2", title: "Vælg din kamp", desc: "Filtrér efter liga eller hold og find den kamp, du vil opleve live." },
  { number: "3", title: "Book din rejse", desc: "Book direkte via Travel Sense — fly, hotel og billet er samlet i én pakke." },
];

export default function RejserPage() {
  const { width } = useWindowDimensions();
  const isDesktop = width >= 900; // tablets get the 3-up grid
  const isMember = useIsMember();

  /* IAP disabled: the page no longer has a non-member call to action, so there
     is nothing left for `useSubscribe` to drive here. To restore it:

       const subscribe = useSubscribe();
       const handlePrimary = () => {
         if (!isMember) subscribe({ source: "rejser" });
         else openTravelSense();
       };

     …and put `handlePrimary` back on the button below, dropping its
     `isMember &&` guard. */

  return (
    <ScrollView style={styles.page} contentContainerStyle={styles.pageContent} showsVerticalScrollIndicator={false}>
      {/* Hero */}
      <View style={[styles.hero, isDesktop && styles.heroDesktop]}>
        <Image source={HERO_IMAGE} style={styles.heroBg} resizeMode="cover" />
        <View style={styles.heroOverlay} />
        <View style={styles.heroTextWrap}>
          <Text style={styles.heroEyebrow}>MEDLEMSFORDEL · REJSER</Text>
          <Text style={[styles.heroTitle, isDesktop && styles.heroTitleDesktop]}>Rejser</Text>
          <Text style={styles.heroDesc}>
            Oplev en lang række forskellige klubber live i PL, cup-turneringerne og Europa. Du sparer penge på det hele som medlem!
          </Text>
          <View style={styles.heroBrandRow}>
            <Text style={styles.heroSub}>I samarbejde med</Text>
            <Image source={TRAVELSENSE_LOGO} style={styles.heroBrandLogo} resizeMode="contain" />
          </View>
        </View>
      </View>

      {/* Body */}
      <View style={[styles.body, isDesktop && styles.bodyDesktop]}>
        <View>
          <Text style={styles.kicker}>KOMMENDE REJSER</Text>
          <Text style={[styles.sectionHeading, isDesktop && styles.sectionHeadingDesktop]}>Book din næste fodboldrejse</Text>
          <Text style={styles.sectionSub}>Oplev kampen live på Englands største stadioner. Som medlem får du medlemsprisen på alle rejser.</Text>

          <GroupTripBar />

          {/* Shared, API-backed trips list (same component as web). Free users see
              the full list but the member price is locked when a discount exists. */}
          <TravelTrips isMember={isMember} isDesktop={isDesktop} />
        </View>

        {/* Membership discount banner */}
        <View style={styles.partnerCard}>
          <View style={styles.partnerTop}>
            <Image source={TRAVELSENSE_LOGO} style={styles.partnerLogo} resizeMode="contain" />
            <View style={styles.discountBadge}>
              <IconDiscount2 size={16} color={DARK} />
              <Text style={styles.discountBadgeText}>MEDLEMSPRIS PÅ ALLE REJSER</Text>
            </View>
          </View>
          <Text style={styles.partnerDesc}>
            {/* IAP disabled: the non-member line was a prompt to buy. Both states
                now describe the partnership rather than sell a membership.
                Was: "Bliv betalende PL Showet-medlem og lås op for medlemsprisen
                på alle fodboldrejser til England, i samarbejde med Travel Sense." */}
            {isMember
              ? "Du er medlem — medlemsprisen er allerede gældende på alle rejser herover."
              : "Medlemmer af PL Showet får medlemsprisen på alle fodboldrejser til England, i samarbejde med Travel Sense."}
          </Text>
          {/* Members only. The non-member label was "BLIV MEDLEM FOR
              MEDLEMSPRIS" and its press called `subscribe()`, which is the
              no-op in `useSubscribe.native.ts` since in-app purchase was
              removed — so the button did nothing at all when tapped. The line
              above already explains that the member price exists, and the trip
              cards below still link every traveller to Travel Sense at the
              regular price, so nothing is lost by dropping it. */}
          {isMember && (
            <View style={styles.ctaRow}>
              {/* Wrapped, not passed directly: `openTravelSense` takes an
                  optional url, and `onPress` would hand it the press event —
                  which is truthy, so `url ?? TRAVEL_SENSE_URL` would resolve to
                  the event object and open nothing. */}
              <Pressable style={styles.primaryBtn} onPress={() => openTravelSense()}>
                <Text style={styles.primaryBtnText}>FIND REJSER PÅ TRAVEL SENSE</Text>
                <IconArrowRight size={16} color={DARK} />
              </Pressable>
            </View>
          )}
        </View>

        {/* Steps */}
        <View>
          <Text style={styles.kicker}>SÅDAN VIRKER DET</Text>
          <View style={[styles.steps, isDesktop && styles.stepsDesktop]}>
            {STEPS.map((step) => (
              <View key={step.number} style={[styles.step, isDesktop && styles.stepDesktop]}>
                <View style={styles.stepNum}>
                  <Text style={styles.stepNumText}>{step.number}</Text>
                </View>
                <View style={styles.stepText}>
                  <Text style={styles.stepTitle}>{step.title}</Text>
                  <Text style={styles.stepDesc}>{step.desc}</Text>
                </View>
              </View>
            ))}
          </View>
        </View>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: DARK },
  pageContent: { flexGrow: 1, paddingBottom: 80 },

  // Hero
  hero: { position: "relative", height: 260, overflow: "hidden", alignItems: "center", justifyContent: "center" },
  heroDesktop: { height: 320 },
  heroBg: { position: "absolute", top: 0, left: 0, right: 0, bottom: 0, width: "100%", height: "100%" },
  heroOverlay: { position: "absolute", top: 0, left: 0, right: 0, bottom: 0, backgroundColor: "rgba(14,10,22,0.8)" },
  heroTextWrap: { position: "relative", alignItems: "center", zIndex: 2, paddingHorizontal: 24 },
  heroEyebrow: { fontFamily: "InterSemiBold", fontSize: 11, letterSpacing: 2, color: GOLD, marginBottom: 12 },
  heroTitle: { fontFamily: "Anton", fontSize: 34, color: CLOUD, textAlign: "center", lineHeight: 42, ...antonLineBox(34, 42, 10) },
  heroTitleDesktop: { fontSize: 52, lineHeight: 62 },
  heroDesc: {
    fontFamily: "Inter",
    fontSize: 15,
    lineHeight: 24,
    color: "rgba(250,249,251,0.85)",
    textAlign: "center",
    maxWidth: 540,
    marginBottom: 18,
  },
  heroBrandRow: { flexDirection: "row", alignItems: "center", gap: 8 },
  heroSub: { fontFamily: "Inter", fontSize: 14, color: GRAY, textAlign: "center" },
  heroBrandLogo: { width: 118, height: 22 },

  // Body shell
  // Tighter side margin on phones so the trip cards read larger.
  body: { paddingHorizontal: 12, paddingTop: 32, gap: 40 },
  bodyDesktop: { paddingHorizontal: 40, paddingTop: 40 },
  kicker: { fontFamily: "InterSemiBold", fontSize: 11, letterSpacing: 1.6, color: GOLD, marginBottom: 12 },
  sectionHeading: { fontFamily: "Anton", fontSize: 26, color: CLOUD, marginBottom: 8 },
  sectionHeadingDesktop: { fontSize: 32 },
  sectionSub: { fontFamily: "Inter", fontSize: 14, color: GRAY, lineHeight: 22, marginBottom: 20, maxWidth: 560 },

  // Membership discount banner
  partnerCard: { backgroundColor: PANEL, borderWidth: 1, borderColor: BORDER, borderRadius: 16, padding: 24, gap: 18 },
  partnerTop: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: 12 },
  partnerLogo: { width: 150, height: 30 },
  discountBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: GOLD,
    borderRadius: 8,
    paddingVertical: 8,
    paddingHorizontal: 12,
  },
  discountBadgeText: { fontFamily: "InterSemiBold", fontSize: 11, letterSpacing: 0.4, color: DARK },
  partnerDesc: { fontFamily: "Inter", fontSize: 14, color: GRAY, lineHeight: 24 },
  ctaRow: { flexDirection: "row", alignItems: "center", gap: 14, flexWrap: "wrap" },
  primaryBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    backgroundColor: GOLD,
    borderRadius: 12,
    paddingVertical: 14,
    paddingHorizontal: 22,
  },
  primaryBtnText: { fontFamily: "InterSemiBold", fontSize: 13, letterSpacing: 0.4, color: DARK },

  // Steps
  steps: { flexDirection: "column", gap: 12 },
  stepsDesktop: { flexDirection: "row", gap: 16 },
  step: {
    flex: 1,
    backgroundColor: PANEL,
    borderWidth: 1,
    borderColor: BORDER,
    borderRadius: 14,
    padding: 20,
    flexDirection: "row",
    gap: 14,
    alignItems: "flex-start",
  },
  stepDesktop: { flexDirection: "column" },
  stepNum: {
    width: 38,
    height: 38,
    borderRadius: 19,
    borderWidth: 1.5,
    borderColor: GOLD,
    alignItems: "center",
    justifyContent: "center",
    flexShrink: 0,
  },
  stepNumText: { fontFamily: "Anton", fontSize: 15, color: GOLD },
  stepText: { flex: 1 },
  stepTitle: { fontFamily: "InterSemiBold", fontSize: 14, color: CLOUD, marginBottom: 6 },
  stepDesc: { fontFamily: "Inter", fontSize: 13, color: GRAY, lineHeight: 21 },
});
