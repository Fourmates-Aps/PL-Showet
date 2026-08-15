// eslint-disable-next-line no-restricted-imports -- matches the sibling web screen; this page styles RN primitives directly.
import { Image, Linking, Pressable, ScrollView, Text, useWindowDimensions, View } from "react-native";
import { StyleSheet } from "react-native-unistyles";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { IconArrowRight, IconDiscount2 } from "@tabler/icons-react-native";
import { TravelTrips } from "@/components/travel/TravelTrips";
import { useIsMember } from "@/utils/useUserProfile";
import { useSubscribe } from "@/services/subscription/useSubscribe";
import { track } from "@/tracking";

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
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const isDesktop = width >= 900; // tablets get the 3-up grid
  const isMember = useIsMember();
  const subscribe = useSubscribe();

  const handlePrimary = () => {
    if (!isMember) subscribe({ source: "rejser" });
    else openTravelSense();
  };

  return (
    <ScrollView
      style={styles.page}
      contentContainerStyle={[styles.pageContent, { paddingBottom: 40 + insets.bottom }]}
      showsVerticalScrollIndicator={false}
    >
      {/* Hero */}
      <View style={styles.hero}>
        <Image source={HERO_IMAGE} style={styles.heroBg} resizeMode="cover" />
        <View style={styles.heroOverlay} />
        <View style={[styles.heroTextWrap, { paddingTop: insets.top + 28 }]}>
          <Text style={styles.heroEyebrow}>MEDLEMSFORDEL · REJSER</Text>
          <Text style={styles.heroTitle}>Rejser</Text>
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
      <View style={styles.body}>
        <View>
          <Text style={styles.kicker}>KOMMENDE REJSER</Text>
          <Text style={styles.sectionHeading}>Book din næste fodboldrejse</Text>
          <Text style={styles.sectionSub}>Oplev kampen live på Englands største stadioner. Som medlem får du medlemsprisen på alle rejser.</Text>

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
            {isMember
              ? "Du er medlem — medlemsprisen er allerede gældende på alle rejser herover."
              : "Bliv betalende PL Showet-medlem og lås op for medlemsprisen på alle fodboldrejser til England, i samarbejde med Travel Sense."}
          </Text>
          <Pressable style={styles.primaryBtn} onPress={handlePrimary}>
            <Text style={styles.primaryBtnText}>{isMember ? "FIND REJSER PÅ TRAVEL SENSE" : "BLIV MEDLEM FOR MEDLEMSPRIS"}</Text>
            <IconArrowRight size={16} color={DARK} />
          </Pressable>
        </View>

        {/* Steps */}
        <View>
          <Text style={styles.kicker}>SÅDAN VIRKER DET</Text>
          <View style={styles.steps}>
            {STEPS.map((step) => (
              <View key={step.number} style={styles.step}>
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
  pageContent: { flexGrow: 1 },

  // Hero
  hero: { position: "relative", minHeight: 240, overflow: "hidden", justifyContent: "flex-end" },
  heroBg: { position: "absolute", top: 0, left: 0, right: 0, bottom: 0, width: "100%", height: "100%" },
  heroOverlay: { position: "absolute", top: 0, left: 0, right: 0, bottom: 0, backgroundColor: "rgba(14,10,22,0.78)" },
  heroTextWrap: { position: "relative", zIndex: 2, paddingHorizontal: 20, paddingBottom: 28 },
  heroEyebrow: { fontFamily: "InterSemiBold", fontSize: 11, letterSpacing: 2, color: GOLD, marginBottom: 10 },
  heroTitle: { fontFamily: "Anton", fontSize: 40, color: CLOUD, lineHeight: 46, marginBottom: 10 },
  heroDesc: { fontFamily: "Inter", fontSize: 14, lineHeight: 22, color: "rgba(250,249,251,0.85)", maxWidth: 540, marginBottom: 16 },
  heroBrandRow: { flexDirection: "row", alignItems: "center", gap: 8 },
  heroSub: { fontFamily: "Inter", fontSize: 13, color: GRAY },
  heroBrandLogo: { width: 118, height: 22 },

  // Body shell
  // Tighter side margin on phones so the trip cards read larger.
  body: { paddingHorizontal: 12, paddingTop: 28, gap: 36 },
  kicker: { fontFamily: "InterSemiBold", fontSize: 11, letterSpacing: 1.6, color: GOLD, marginBottom: 10 },
  sectionHeading: { fontFamily: "Anton", fontSize: 26, color: CLOUD, marginBottom: 8 },
  sectionSub: { fontFamily: "Inter", fontSize: 14, color: GRAY, lineHeight: 22, marginBottom: 20, maxWidth: 560 },

  // Membership discount banner
  partnerCard: { backgroundColor: PANEL, borderWidth: 1, borderColor: BORDER, borderRadius: 16, padding: 20, gap: 16 },
  partnerTop: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: 12 },
  partnerLogo: { width: 140, height: 28 },
  discountBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: GOLD,
    borderRadius: 8,
    paddingVertical: 8,
    paddingHorizontal: 12,
  },
  discountBadgeText: { fontFamily: "InterSemiBold", fontSize: 10, letterSpacing: 0.4, color: DARK },
  partnerDesc: { fontFamily: "Inter", fontSize: 14, color: GRAY, lineHeight: 22 },
  primaryBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    backgroundColor: GOLD,
    borderRadius: 12,
    paddingVertical: 14,
    paddingHorizontal: 22,
  },
  primaryBtnText: { fontFamily: "InterSemiBold", fontSize: 13, letterSpacing: 0.4, color: DARK },

  // Steps
  steps: { flexDirection: "column", gap: 12 },
  step: {
    backgroundColor: PANEL,
    borderWidth: 1,
    borderColor: BORDER,
    borderRadius: 14,
    padding: 18,
    flexDirection: "row",
    gap: 14,
    alignItems: "flex-start",
  },
  stepNum: { width: 38, height: 38, borderRadius: 19, borderWidth: 1.5, borderColor: GOLD, alignItems: "center", justifyContent: "center" },
  stepNumText: { fontFamily: "Anton", fontSize: 15, color: GOLD },
  stepText: { flex: 1 },
  stepTitle: { fontFamily: "InterSemiBold", fontSize: 14, color: CLOUD, marginBottom: 6 },
  stepDesc: { fontFamily: "Inter", fontSize: 13, color: GRAY, lineHeight: 21 },
});
