// eslint-disable-next-line no-restricted-imports -- matches sibling web dashboard screens which use RN primitives directly.
import { Image, Linking, Pressable, ScrollView, Text, useWindowDimensions, View } from "react-native";
import { StyleSheet } from "react-native-unistyles";
import { IconArrowRight, IconDiscount2 } from "@tabler/icons-react-native";
import { TravelTrips } from "@/components/travel/TravelTrips";
import { GroupTripBar } from "@/components/travel/GroupTripBar";
import { useIsMember } from "@/utils/useUserProfile";
import { useSubscribe } from "@/services/subscription/useSubscribe";
import { track } from "@/tracking";

const DARK = "#0E0A16";
const PANEL = "#1C1625";
const GOLD = "#F2C94C";
const GRAY = "#9CA3AF";
const CLOUD = "#FAF9FB";
const BORDER = "rgba(255,255,255,0.08)";

const TRAVEL_SENSE_URL = "https://www.travelsense.dk/flere-kampe-en-weekend/3948-pl-showet-grupperejse-everton-liverpool.html";

const openTravelSense = (url?: string | null) => {
  track("REJSER_OPEN_TRAVEL_SENSE", { url: url ?? TRAVEL_SENSE_URL });
  Linking.openURL(url ?? TRAVEL_SENSE_URL);
};

const STEPS = [
  { number: "1", title: "Vær betalende medlem", desc: "Aktive PL Showet Premium-medlemmer får medlemsprisen på alle rejser." },
  { number: "2", title: "Vælg din kamp", desc: "Filtrér efter liga eller hold og find den kamp, du vil opleve live." },
  { number: "3", title: "Book din rejse", desc: "Book direkte via Travel Sense — fly, hotel og billet er samlet i én pakke." },
];

export default function RejserPageWeb() {
  const { width } = useWindowDimensions();
  const isDesktop = width >= 900;
  const isMember = useIsMember();
  const subscribe = useSubscribe();

  const handlePrimary = () => {
    if (!isMember) subscribe({ source: "rejser" });
    else openTravelSense();
  };

  return (
    <ScrollView style={styles.page} contentContainerStyle={styles.pageContent}>
      {/* Hero */}
      <View style={[styles.hero, isDesktop && styles.heroDesktop]}>
        <Image source={{ uri: "/images/app/on-tour.jpg" }} style={styles.heroBg} resizeMode="cover" />
        <View style={styles.heroOverlay} />
        <View style={styles.heroTextWrap}>
          <Text style={styles.heroEyebrow}>MEDLEMSFORDEL · REJSER</Text>
          <Text style={[styles.heroTitle, isDesktop && styles.heroTitleDesktop]}>Rejser</Text>
          <Text style={styles.heroDesc}>
            Oplev en lang række forskellige klubber live i PL, cup-turneringerne og Europa. Du sparer penge på det hele som medlem!
          </Text>
          <View style={styles.heroBrandRow}>
            <Text style={styles.heroSub}>I samarbejde med</Text>
            <Image source={{ uri: "/images/app/sponsors/travelsense.png" }} style={styles.heroBrandLogo} resizeMode="contain" />
          </View>
        </View>
      </View>

      {/* Body */}
      <View style={[styles.body, isDesktop && styles.bodyDesktop]}>
        <View style={styles.tripsSection}>
          <Text style={styles.kicker}>KOMMENDE REJSER</Text>
          <Text style={[styles.sectionHeading, isDesktop && styles.sectionHeadingDesktop]}>Book din næste fodboldrejse</Text>
          <Text style={styles.sectionSub}>Oplev kampen live på Englands største stadioner. Som medlem får du medlemsprisen på alle rejser.</Text>

          <GroupTripBar />

          {/* Shared, API-backed trips list. Free users see the full list but the
              member price is locked (they can still book at the normal price). */}
          <TravelTrips isMember={isMember} isDesktop={isDesktop} />
        </View>

        {/* Membership discount banner */}
        <View style={styles.partnerCard}>
          <View style={styles.partnerTop}>
            <Image source={{ uri: "/images/app/sponsors/travelsense.png" }} style={styles.partnerLogo} resizeMode="contain" />
            <View style={styles.discountBadge}>
              <IconDiscount2 size={16} color={DARK} />
              <Text style={styles.discountBadgeText}>MEDLEMSPRIS PÅ ALLE REJSER</Text>
            </View>
          </View>
          <Text style={styles.partnerDesc}>
            {isMember
              ? "Du er medlem — medlemsprisen er allerede gældende på alle rejser herover."
              : "Bliv betalende PL Showet-medlem og lås op for medlemsprisen på alle fodboldrejser til England, i samarbejde med Travel Sense."}
          </Text>
          <View style={styles.ctaRow}>
            <Pressable style={styles.primaryBtn} onPress={handlePrimary}>
              <Text style={styles.primaryBtnText}>{isMember ? "FIND REJSER PÅ TRAVEL SENSE" : "BLIV MEDLEM FOR MEDLEMSPRIS"}</Text>
              <IconArrowRight size={16} color={DARK} />
            </Pressable>
          </View>
        </View>

        {/* Steps */}
        <View style={styles.stepsSection}>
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
  heroTitle: { fontFamily: "Anton", fontSize: 34, color: CLOUD, textAlign: "center", lineHeight: 42, marginBottom: 10 },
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
  // Tighter side margin on phones so the trip cards read larger; desktop keeps
  // its roomier padding via bodyDesktop below.
  body: { paddingHorizontal: 12, paddingTop: 32, gap: 40 },
  bodyDesktop: { _web: { maxWidth: 1080, marginHorizontal: "auto" as any, width: "100%", paddingHorizontal: 40, paddingTop: 40 } },
  kicker: { fontFamily: "InterSemiBold", fontSize: 11, letterSpacing: 1.6, color: GOLD, marginBottom: 12 },

  // Trips section
  tripsSection: {},
  sectionHeading: { fontFamily: "Anton", fontSize: 26, color: CLOUD, marginBottom: 8 },
  sectionHeadingDesktop: { fontSize: 32 },
  sectionSub: { fontFamily: "Inter", fontSize: 14, color: GRAY, lineHeight: 22, marginBottom: 20, maxWidth: 560 },

  // Filters
  filterRow: { flexDirection: "row", flexWrap: "wrap", alignItems: "center", gap: 8, marginBottom: 14 },
  chip: {
    borderWidth: 1,
    borderColor: BORDER,
    borderRadius: 999,
    paddingHorizontal: 16,
    height: 34,
    justifyContent: "center",
    backgroundColor: PANEL,
    _web: { cursor: "pointer" as any },
  },
  chipActive: { backgroundColor: GOLD, borderColor: GOLD },
  chipText: { fontFamily: "InterSemiBold", fontSize: 12, letterSpacing: 0.3, color: GRAY },
  chipTextActive: { color: DARK },
  clearChip: { flexDirection: "row", alignItems: "center", gap: 6, height: 34, paddingHorizontal: 12, _web: { cursor: "pointer" as any } },
  clearChipText: { fontFamily: "InterSemiBold", fontSize: 12, color: GRAY },

  // Grid
  grid: { flexDirection: "row", flexWrap: "wrap", gap: 16, marginTop: 8 },
  gridItem: { width: "100%" },
  gridItemDesktop: { _web: { width: "calc((100% - 32px) / 3)" as any, flexGrow: 1 } },

  // Trip card
  tripCard: {
    backgroundColor: PANEL,
    borderWidth: 1,
    borderColor: BORDER,
    borderRadius: 16,
    overflow: "hidden",
    _web: { cursor: "pointer" as any, transition: "transform 0.15s ease, border-color 0.15s ease" as any },
  },
  tripTop: {
    position: "relative",
    minHeight: 150,
    padding: 16,
    justifyContent: "space-between",
    overflow: "hidden",
  },
  tripImg: { opacity: 0.32 },
  tripTopRow: { flexDirection: "row", position: "relative" },
  leagueBadge: {
    alignSelf: "flex-start",
    backgroundColor: "rgba(14,10,22,0.55)",
    borderRadius: 6,
    paddingVertical: 4,
    paddingHorizontal: 9,
  },
  leagueBadgeText: { fontFamily: "InterSemiBold", fontSize: 9, letterSpacing: 1, color: CLOUD, textTransform: "uppercase" },
  tripMatch: { fontFamily: "Anton", fontSize: 20, lineHeight: 24, position: "relative" },
  tripMeta: { fontFamily: "InterSemiBold", fontSize: 11.5, marginTop: 6, opacity: 0.85, position: "relative" },

  tripFooter: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 10,
    padding: 16,
    backgroundColor: PANEL,
    borderTopWidth: 1,
    borderTopColor: BORDER,
  },
  tripPrices: { flexShrink: 1 },
  normalPrice: { fontFamily: "Inter", fontSize: 12, color: GRAY },
  normalPriceStruck: { textDecorationLine: "line-through" },
  memberPriceRow: { flexDirection: "row", alignItems: "baseline", gap: 6, marginTop: 2 },
  memberPrice: { fontFamily: "Anton", fontSize: 20, color: GOLD },
  memberPriceLabel: { fontFamily: "InterSemiBold", fontSize: 10, letterSpacing: 0.4, color: GRAY, textTransform: "uppercase" },
  seeTrip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    backgroundColor: GOLD,
    borderRadius: 10,
    paddingVertical: 9,
    paddingHorizontal: 14,
    flexShrink: 0,
  },
  seeTripText: { fontFamily: "InterSemiBold", fontSize: 11, letterSpacing: 0.5, color: DARK },

  // States
  loadingCard: { backgroundColor: PANEL, borderWidth: 1, borderColor: BORDER, borderRadius: 16, paddingVertical: 48, alignItems: "center" },
  loadingText: { fontFamily: "Inter", fontSize: 14, color: GRAY },
  emptyCard: {
    backgroundColor: PANEL,
    borderWidth: 1,
    borderColor: BORDER,
    borderRadius: 16,
    paddingVertical: 40,
    alignItems: "center",
    gap: 14,
  },
  emptyIcon: {
    width: 48,
    height: 48,
    borderRadius: 14,
    backgroundColor: "rgba(242,201,76,0.12)",
    alignItems: "center",
    justifyContent: "center",
  },
  emptyText: { fontFamily: "Inter", fontSize: 14, color: GRAY },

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
    _web: { cursor: "pointer" as any },
  },
  primaryBtnText: { fontFamily: "InterSemiBold", fontSize: 13, letterSpacing: 0.4, color: DARK },

  // Steps
  stepsSection: {},
  steps: { flexDirection: "column", gap: 12 },
  stepsDesktop: { _web: { flexDirection: "row", gap: 16 }, flexDirection: "row" },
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
