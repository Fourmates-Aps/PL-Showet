// eslint-disable-next-line no-restricted-imports -- matches sibling web dashboard screens which use RN primitives directly.
import { Image, Linking, Pressable, ScrollView, Text, useWindowDimensions, View } from "react-native";
import { StyleSheet } from "react-native-unistyles";
import { IconArrowRight, IconDiscount2, IconPlane } from "@tabler/icons-react-native";
import { TravelDeal, useTravelDeals } from "@/api/travel";
import { useIsMember } from "@/utils/useUserProfile";
import { useSubscribe } from "@/services/subscription/useSubscribe";
import { track } from "@/tracking";

const DARK = "#0E0A16";
const PANEL = "#1C1625";
const GOLD = "#F2C94C";
const GRAY = "#9CA3AF";
const CLOUD = "#FAF9FB";
const BORDER = "rgba(255,255,255,0.08)";
const GOLD_SOFT = "rgba(242,201,76,0.12)";

// Public Travel Sense landing for PL Showet group trips (see app.config.ts /grupperejse redirect).
const TRAVEL_SENSE_URL =
  "https://www.travelsense.dk/flere-kampe-en-weekend/3948-pl-showet-grupperejse-everton-liverpool.html";

const STEPS = [
  { number: "1", title: "Vær betalende medlem", desc: "Aktive PL Showet Premium-medlemmer er berettiget til partner-rabatten." },
  { number: "2", title: "Find din rejse", desc: "Gennemse rejsepakker til Premier League-kampe hos Travel Sense." },
  { number: "3", title: "Kontakt os for rabat", desc: "Skriv til os via appen, så sender vi din personlige rabatkode." },
];

const TEAMS = [
  { abbr: "LIV", color: "#C8102E" },
  { abbr: "MU", color: "#DA291C" },
  { abbr: "ARS", color: "#EF0107" },
  { abbr: "CHE", color: "#034694" },
  { abbr: "TOT", color: "#132257" },
  { abbr: "MCI", color: "#6CABDD" },
];

const openTravelSense = (url?: string) => {
  track("REJSER_OPEN_TRAVEL_SENSE", { url: url ?? TRAVEL_SENSE_URL });
  Linking.openURL(url ?? TRAVEL_SENSE_URL);
};

const TripCard = ({ trip }: { trip: TravelDeal }) => (
  <Pressable style={styles.tripCard} onPress={() => openTravelSense(trip.url)}>
    <View style={styles.tripImgWrap}>
      {trip.image ? (
        <Image source={{ uri: trip.image }} style={styles.tripImg} resizeMode="cover" />
      ) : (
        <View style={styles.tripImgFallback}>
          <IconPlane size={26} color={GOLD} />
        </View>
      )}
      {trip.memberDiscount && (
        <View style={styles.tripDiscount}>
          <Text style={styles.tripDiscountText}>MEDLEMSRABAT</Text>
        </View>
      )}
    </View>
    <View style={styles.tripBody}>
      <Text style={styles.tripTitle} numberOfLines={2}>
        {trip.title}
      </Text>
      {!!(trip.stadium || trip.date) && (
        <Text style={styles.tripMeta}>{[trip.stadium, trip.date].filter(Boolean).join(" · ")}</Text>
      )}
      <View style={styles.tripFooter}>
        {!!trip.price && <Text style={styles.tripPrice}>{trip.price}</Text>}
        <View style={styles.tripBtn}>
          <Text style={styles.tripBtnText}>SE REJSE</Text>
        </View>
      </View>
    </View>
  </Pressable>
);

export default function RejserPageWeb() {
  const { width } = useWindowDimensions();
  const isDesktop = width >= 900;
  const isMember = useIsMember();
  const subscribe = useSubscribe();
  const { data: deals, isLoading } = useTravelDeals();

  const hasDeals = !!deals && deals.length > 0;

  const handlePrimary = () => {
    if (!isMember) {
      subscribe({ source: "rejser" });
      return;
    }
    openTravelSense();
  };

  return (
    <ScrollView style={styles.page} contentContainerStyle={styles.pageContent}>
      {/* Hero */}
      <View style={[styles.hero, isDesktop && styles.heroDesktop]}>
        <Image source={{ uri: "/images/app/on-tour.jpg" }} style={styles.heroBg} resizeMode="cover" />
        <View style={styles.heroOverlay} />
        <View style={styles.heroTextWrap}>
          <Text style={styles.heroEyebrow}>MEDLEMSFORDEL · REJSER</Text>
          <Text style={[styles.heroTitle, isDesktop && styles.heroTitleDesktop]}>{"REJSER TIL\nPREMIER LEAGUE"}</Text>
          <View style={styles.heroBrandRow}>
            <Text style={styles.heroSub}>I samarbejde med</Text>
            <Image source={{ uri: "/images/app/sponsors/travelsense.png" }} style={styles.heroBrandLogo} resizeMode="contain" />
          </View>
        </View>
      </View>

      {/* Body */}
      <View style={[styles.body, isDesktop && styles.bodyDesktop]}>
        {/* Trips — API-driven via useTravelDeals() */}
        <View style={styles.tripsSection}>
          <Text style={styles.kicker}>KOMMENDE REJSER</Text>
          <Text style={[styles.sectionHeading, isDesktop && styles.sectionHeadingDesktop]}>Book din næste fodboldrejse</Text>
          <Text style={styles.sectionSub}>Live rejser fra vores partner Travel Sense — gennemse og book direkte herfra.</Text>

          {isLoading ? (
            <View style={styles.loadingCard}>
              <Text style={styles.loadingText}>Henter rejser…</Text>
            </View>
          ) : hasDeals ? (
            <View style={styles.grid}>
              {deals.map((trip) => (
                <View key={trip.id} style={[styles.gridItem, isDesktop && styles.gridItemDesktop]}>
                  <TripCard trip={trip} />
                </View>
              ))}
            </View>
          ) : (
            <View style={styles.comingCard}>
              <View style={styles.comingIcon}>
                <IconPlane size={24} color={GOLD} />
              </View>
              <Text style={styles.comingBadge}>KOMMER SNART</Text>
              <Text style={styles.comingHeading}>Live rejser lige om lidt</Text>
              <Text style={styles.comingSub}>
                Vi kobler Travel Sense-rejser på, så du kan gennemse, sammenligne og booke direkte herfra. Indtil da finder
                du de aktuelle grupperejser hos Travel Sense.
              </Text>
              <Pressable style={styles.comingBtn} onPress={() => openTravelSense()}>
                <Text style={styles.comingBtnText}>SE REJSER HOS TRAVEL SENSE</Text>
                <IconArrowRight size={16} color={DARK} />
              </Pressable>
            </View>
          )}
        </View>

        {/* Partnership + discount */}
        <View style={styles.partnerCard}>
          <View style={styles.partnerTop}>
            <Image
              source={{ uri: "/images/app/sponsors/travelsense.png" }}
              style={styles.partnerLogo}
              resizeMode="contain"
            />
            <View style={styles.discountBadge}>
              <IconDiscount2 size={16} color={DARK} />
              <Text style={styles.discountBadgeText}>OP TIL 10% RABAT SOM MEDLEM</Text>
            </View>
          </View>
          <Text style={styles.partnerDesc}>
            Som betalende PL Showet-medlem har du adgang til eksklusive rejserabatter hos vores partner Travel Sense —
            Skandinaviens specialister i fodboldrejser til Premier League.
          </Text>

          <View style={styles.ctaRow}>
            <Pressable style={styles.primaryBtn} onPress={handlePrimary}>
              <Text style={styles.primaryBtnText}>
                {isMember ? "FIND REJSER PÅ TRAVEL SENSE" : "BLIV MEDLEM FOR 10% RABAT"}
              </Text>
              <IconArrowRight size={16} color={DARK} />
            </Pressable>
            {!isMember && (
              <Pressable style={styles.ghostBtn} onPress={() => openTravelSense()}>
                <Text style={styles.ghostBtnText}>Se rejser uden rabat</Text>
              </Pressable>
            )}
          </View>
        </View>

        {/* Steps */}
        <View style={styles.stepsSection}>
          <Text style={styles.kicker}>SÅDAN FÅR DU RABAT</Text>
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

        {/* Popular destinations */}
        <View style={styles.teamSection}>
          <Text style={styles.kicker}>POPULÆRE DESTINATIONER</Text>
          <View style={styles.teamRow}>
            {TEAMS.map((t) => (
              <View key={t.abbr} style={[styles.teamCircle, { backgroundColor: t.color }]}>
                <Text style={styles.teamAbbr}>{t.abbr}</Text>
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
  heroEyebrow: { fontFamily: "LatoBold", fontSize: 11, letterSpacing: 2, color: GOLD, marginBottom: 12 },
  heroTitle: { fontFamily: "GoboldBold", fontSize: 34, color: CLOUD, textAlign: "center", lineHeight: 42, marginBottom: 10 },
  heroTitleDesktop: { fontSize: 52, lineHeight: 62 },
  heroBrandRow: { flexDirection: "row", alignItems: "center", gap: 8 },
  heroSub: { fontFamily: "Lato", fontSize: 14, color: GRAY, textAlign: "center" },
  heroBrandLogo: { width: 118, height: 22 },

  // Body shell
  body: { paddingHorizontal: 20, paddingTop: 32, gap: 40 },
  bodyDesktop: { _web: { maxWidth: 980, marginHorizontal: "auto" as any, width: "100%", paddingHorizontal: 40, paddingTop: 40 } },
  kicker: { fontFamily: "LatoBold", fontSize: 11, letterSpacing: 1.6, color: GOLD, marginBottom: 12 },

  // Trips section
  tripsSection: {},
  sectionHeading: { fontFamily: "GoboldBold", fontSize: 26, color: CLOUD, marginBottom: 8 },
  sectionHeadingDesktop: { fontSize: 32 },
  sectionSub: { fontFamily: "Lato", fontSize: 14, color: GRAY, lineHeight: 22, marginBottom: 22, maxWidth: 560 },

  grid: { flexDirection: "row", flexWrap: "wrap", gap: 16 },
  gridItem: { width: "100%" },
  gridItemDesktop: { _web: { width: "calc((100% - 32px) / 3)" as any, flexGrow: 1 } },

  tripCard: {
    backgroundColor: PANEL,
    borderWidth: 1,
    borderColor: BORDER,
    borderRadius: 14,
    overflow: "hidden",
    _web: { cursor: "pointer" as any },
  },
  tripImgWrap: { width: "100%", aspectRatio: 16 / 9, backgroundColor: "#12001a", position: "relative" },
  tripImg: { width: "100%", height: "100%" },
  tripImgFallback: { width: "100%", height: "100%", alignItems: "center", justifyContent: "center" },
  tripDiscount: {
    position: "absolute",
    top: 10,
    left: 10,
    backgroundColor: GOLD,
    borderRadius: 6,
    paddingVertical: 4,
    paddingHorizontal: 8,
  },
  tripDiscountText: { fontFamily: "LatoBold", fontSize: 9, letterSpacing: 0.6, color: DARK },
  tripBody: { padding: 16 },
  tripTitle: { fontFamily: "LatoBold", fontSize: 15, color: CLOUD, lineHeight: 21 },
  tripMeta: { fontFamily: "Lato", fontSize: 12.5, color: GRAY, marginTop: 6 },
  tripFooter: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginTop: 16 },
  tripPrice: { fontFamily: "GoboldBold", fontSize: 17, color: GOLD },
  tripBtn: { backgroundColor: GOLD_SOFT, borderRadius: 8, paddingVertical: 7, paddingHorizontal: 12 },
  tripBtnText: { fontFamily: "LatoBold", fontSize: 10, letterSpacing: 0.6, color: GOLD },

  loadingCard: {
    backgroundColor: PANEL,
    borderWidth: 1,
    borderColor: BORDER,
    borderRadius: 16,
    paddingVertical: 48,
    alignItems: "center",
  },
  loadingText: { fontFamily: "Lato", fontSize: 14, color: GRAY },

  comingCard: {
    backgroundColor: PANEL,
    borderWidth: 1,
    borderColor: "rgba(242,201,76,0.28)",
    borderRadius: 18,
    paddingVertical: 40,
    paddingHorizontal: 28,
    alignItems: "center",
  },
  comingIcon: {
    width: 52,
    height: 52,
    borderRadius: 15,
    backgroundColor: GOLD_SOFT,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 16,
  },
  comingBadge: { fontFamily: "LatoBold", fontSize: 11, letterSpacing: 2, color: GOLD, marginBottom: 10 },
  comingHeading: { fontFamily: "GoboldBold", fontSize: 22, color: CLOUD, textAlign: "center", marginBottom: 12 },
  comingSub: { fontFamily: "Lato", fontSize: 14, color: GRAY, lineHeight: 23, textAlign: "center", maxWidth: 520, marginBottom: 24 },
  comingBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    backgroundColor: GOLD,
    borderRadius: 12,
    paddingVertical: 14,
    paddingHorizontal: 22,
    _web: { cursor: "pointer" as any },
  },
  comingBtnText: { fontFamily: "LatoBold", fontSize: 13, letterSpacing: 0.4, color: DARK },

  // Partnership card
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
  discountBadgeText: { fontFamily: "LatoBold", fontSize: 11, letterSpacing: 0.4, color: DARK },
  partnerDesc: { fontFamily: "Lato", fontSize: 14, color: GRAY, lineHeight: 24 },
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
  primaryBtnText: { fontFamily: "LatoBold", fontSize: 13, letterSpacing: 0.4, color: DARK },
  ghostBtn: { _web: { cursor: "pointer" as any } },
  ghostBtnText: { fontFamily: "Lato", fontSize: 13, color: GRAY, textDecorationLine: "underline" },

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
  stepNumText: { fontFamily: "GoboldBold", fontSize: 15, color: GOLD },
  stepText: { flex: 1 },
  stepTitle: { fontFamily: "LatoBold", fontSize: 14, color: CLOUD, marginBottom: 6 },
  stepDesc: { fontFamily: "Lato", fontSize: 13, color: GRAY, lineHeight: 21 },

  // Destinations
  teamSection: { gap: 14 },
  teamRow: { flexDirection: "row", gap: 12, flexWrap: "wrap" },
  teamCircle: { width: 52, height: 52, borderRadius: 26, alignItems: "center", justifyContent: "center" },
  teamAbbr: { fontFamily: "LatoBold", fontSize: 11, color: CLOUD, letterSpacing: 0.3 },
});
