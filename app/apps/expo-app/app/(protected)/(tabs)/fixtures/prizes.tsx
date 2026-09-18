// eslint-disable-next-line no-restricted-imports -- mirrors the web Præmier screen, which styles RN primitives directly.
import { Image, Linking, Pressable, ScrollView, Text, useWindowDimensions, View } from "react-native";
import { StyleSheet } from "react-native-unistyles";
import { IconAlertSquareRounded, IconExternalLink } from "@tabler/icons-react-native";
import { useFixturesMainPrizes, useFixturesRoundPrizes } from "@/api/fixtures";
import { isIOS } from "@/utils/isIOS";

/**
 * Native twin of `fixtures/prizes.web.tsx`.
 *
 * Same podium cards, same round-prize rows, same admin-editable data with the
 * same hard-coded fallback. The Apple disclaimer below is the only addition: App
 * Store review requires a sweepstakes to state Apple is not involved, so it
 * shows on iOS only, carried over from the screen this replaces.
 */

const DARK = "#0E0A16";
const PANEL = "#1C1625";
const GOLD = "#F2C94C";
const GRAY = "#9CA3AF";
const CLOUD = "#FAF9FB";
const BORDER = "rgba(255,255,255,0.08)";

// Podium accent per placement.
const RANK_COLORS: Record<number, string> = { 1: "#F2C94C", 2: "#C4CBD4", 3: "#CD8B54" };

interface MainPrize {
  number: number;
  name: string;
  price: string;
  link: string;
  source: string;
}

const MAIN_PRIZES: MainPrize[] = [
  {
    number: 1,
    name: 'Cepter 55" 4K UHD Google TV',
    price: "5.499 kr.",
    link: "https://www.power.dk/tv-og-lyd/tv/cepter-55-4k-uhd-google-tv-cr55eu6002a/p-4119759/",
    source: "https://ik.imagekit.io/dhc3ewhwfu/prizes/pl-2025-26/prize1.png",
  },
  {
    number: 2,
    name: 'Cepter Atilius X1 27" QHD gamingskærm',
    price: "2.499 kr.",
    link: "https://www.power.dk/cepter-atilius-x1-27-qhd-gamingskaerm/p-4110017/",
    source: "https://ik.imagekit.io/dhc3ewhwfu/prizes/pl-2025-26/prize2.png",
  },
  {
    number: 3,
    name: "Cepter Soundbar 3",
    price: "1.499 kr.",
    link: "https://www.power.dk/cepter-soundbar-3-21-soundbar-graa/p-3076355/",
    source: "https://ik.imagekit.io/dhc3ewhwfu/prizes/pl-2025-26/prize3.png",
  },
];

const openLink = (url?: string | null) => {
  if (url) Linking.openURL(url).catch(() => {});
};

const PrizeCard = ({ prize, isDesktop }: { prize: MainPrize; isDesktop: boolean }) => {
  const accent = RANK_COLORS[prize.number] ?? GOLD;
  return (
    <Pressable style={[styles.prizeCard, isDesktop && styles.prizeCardDesktop]} onPress={() => openLink(prize.link)}>
      <View style={[styles.rankBadge, { backgroundColor: accent }]}>
        <Text style={styles.rankBadgeText}>{prize.number}</Text>
      </View>
      <View style={styles.prizeImageWrap}>
        <Image source={{ uri: prize.source }} style={styles.prizeImage} resizeMode="contain" />
      </View>
      <View style={styles.prizeBody}>
        <Text style={styles.prizePlace}>{prize.number}. PLADS</Text>
        <Text style={styles.prizeName} numberOfLines={2}>
          {prize.name}
        </Text>
        <View style={styles.prizeFooter}>
          <Text style={[styles.prizeValue, { color: accent }]}>{prize.price}</Text>
          <View style={styles.prizeLink}>
            <Text style={styles.prizeLinkText}>Se hos POWER</Text>
            <IconExternalLink size={13} color={GRAY} />
          </View>
        </View>
      </View>
    </Pressable>
  );
};

export default function FixturesPrizes() {
  const { width } = useWindowDimensions();
  const isDesktop = width >= 900;
  const { data: roundPrizes } = useFixturesRoundPrizes();
  const { data: mainPrizes } = useFixturesMainPrizes();

  // Admin-editable prizes take over when present; otherwise keep the hardcoded podium.
  const prizes: MainPrize[] =
    mainPrizes && mainPrizes.length > 0
      ? mainPrizes.map((p) => ({
          number: p.rank,
          name: p.name,
          price: p.price ?? "",
          link: p.link ?? "",
          source: p.image ?? "",
        }))
      : MAIN_PRIZES;

  return (
    <ScrollView style={styles.page} contentContainerStyle={styles.pageContent} showsVerticalScrollIndicator={false}>
      <View style={[styles.inner, isDesktop && styles.innerDesktop]}>
        <Text style={styles.breadcrumb}>PROFIL / FIXTURES / PRÆMIER</Text>
        <Text style={styles.h1}>Fixtures-præmier 2026/27</Text>
        <Text style={styles.subtitle}>De tre bedste i den samlede stilling når sæsonen er slut, vinder følgende præmier!</Text>

        <View style={[styles.prizeGrid, isDesktop && styles.prizeGridDesktop]}>
          {prizes.map((p, i) => (
            <PrizeCard key={`${p.number}-${i}`} prize={p} isDesktop={isDesktop} />
          ))}
        </View>

        {!!roundPrizes && roundPrizes.length > 0 && (
          <>
            <Text style={styles.sectionTitle}>Rundepræmier · forår 2026</Text>
            <Text style={styles.subtitle}>
              Udover hovedpræmierne er der også en præmie på højkant hver runde til spilleren med flest point i runden.
            </Text>

            <View style={styles.roundList}>
              {roundPrizes.map((prize) => {
                const clickable = !!prize.link;
                return (
                  <Pressable key={prize.round_number} style={styles.roundRow} disabled={!clickable} onPress={() => openLink(prize.link)}>
                    <View style={styles.roundNum}>
                      <Text style={styles.roundNumText}>R{prize.round_number}</Text>
                    </View>
                    {prize.image ? <Image source={{ uri: prize.image }} style={styles.roundImage} resizeMode="cover" /> : null}
                    <View style={styles.roundInfo}>
                      <Text style={styles.roundName} numberOfLines={1}>
                        {prize.name}
                      </Text>
                      {!!prize.price && <Text style={styles.roundValue}>Værdi: {prize.price}</Text>}
                    </View>
                    {clickable && (
                      <View style={styles.roundLink}>
                        <Text style={styles.roundLinkText}>Se hos POWER</Text>
                        <IconExternalLink size={14} color={GRAY} />
                      </View>
                    )}
                  </Pressable>
                );
              })}
            </View>
          </>
        )}

        {/* App Store requirement — iOS only, no web counterpart. */}
        {isIOS && (
          <View style={styles.appleNote}>
            <View style={styles.noteIcon}>
              <IconAlertSquareRounded size={18} color={GOLD} />
            </View>
            <View style={styles.noteTextWrap}>
              <Text style={styles.noteTitle}>Bemærk</Text>
              <Text style={styles.noteBody}>Apple Inc. er hverken sponsor, partner eller på anden måde involveret i denne konkurrence.</Text>
            </View>
          </View>
        )}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: DARK },
  pageContent: { flexGrow: 1, paddingBottom: 80 },
  inner: { paddingHorizontal: 20, paddingTop: 24 },
  innerDesktop: { paddingHorizontal: 40, paddingTop: 28 },
  breadcrumb: { fontFamily: "InterSemiBold", fontSize: 11, letterSpacing: 1.5, color: GOLD, marginBottom: 10 },
  h1: { fontFamily: "Anton", fontSize: 32, color: CLOUD, marginBottom: 10 },
  subtitle: { fontFamily: "Inter", fontSize: 14, color: GRAY, lineHeight: 22, marginBottom: 26, maxWidth: 620 },
  sectionTitle: { fontFamily: "Anton", fontSize: 18, color: CLOUD, marginTop: 12, marginBottom: 12 },

  prizeGrid: { gap: 16, marginBottom: 12 },
  prizeGridDesktop: { flexDirection: "row" },
  prizeCard: {
    flex: 1,
    backgroundColor: PANEL,
    borderWidth: 1,
    borderColor: BORDER,
    borderRadius: 16,
    overflow: "hidden",
    position: "relative",
  },
  prizeCardDesktop: { flexBasis: 0 },
  rankBadge: {
    position: "absolute",
    top: 14,
    left: 14,
    zIndex: 2,
    width: 30,
    height: 30,
    borderRadius: 15,
    alignItems: "center",
    justifyContent: "center",
  },
  rankBadgeText: { fontFamily: "Anton", fontSize: 15, color: DARK },
  prizeImageWrap: {
    height: 180,
    backgroundColor: "#12001a",
    alignItems: "center",
    justifyContent: "center",
    padding: 20,
  },
  prizeImage: { width: "100%", height: "100%" },
  prizeBody: { padding: 18 },
  prizePlace: { fontFamily: "InterSemiBold", fontSize: 10, letterSpacing: 1.5, color: GRAY, marginBottom: 6 },
  prizeName: { fontFamily: "InterSemiBold", fontSize: 16, color: CLOUD, lineHeight: 22, marginBottom: 14, minHeight: 44 },
  prizeFooter: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  prizeValue: { fontFamily: "Anton", fontSize: 18 },
  prizeLink: { flexDirection: "row", alignItems: "center", gap: 5 },
  prizeLinkText: { fontFamily: "InterSemiBold", fontSize: 11, color: GRAY },

  roundList: { gap: 10, marginTop: 4 },
  roundRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
    backgroundColor: PANEL,
    borderWidth: 1,
    borderColor: BORDER,
    borderRadius: 12,
    paddingVertical: 12,
    paddingHorizontal: 14,
  },
  roundNum: {
    width: 40,
    height: 40,
    borderRadius: 10,
    backgroundColor: "rgba(242,201,76,0.12)",
    alignItems: "center",
    justifyContent: "center",
  },
  roundNumText: { fontFamily: "Anton", fontSize: 13, color: GOLD },
  roundImage: {
    width: 52,
    height: 52,
    borderRadius: 10,
    backgroundColor: "#12001a",
    borderWidth: 1,
    borderColor: BORDER,
  },
  roundInfo: { flex: 1, minWidth: 0 },
  roundName: { fontFamily: "InterSemiBold", fontSize: 14, color: CLOUD },
  roundValue: { fontFamily: "Inter", fontSize: 12, color: GRAY, marginTop: 2 },
  roundLink: { flexDirection: "row", alignItems: "center", gap: 5, flexShrink: 0 },
  roundLinkText: { fontFamily: "InterSemiBold", fontSize: 11, color: GRAY },

  // iOS-only Apple disclaimer, styled as one of this page's own cards.
  appleNote: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
    backgroundColor: PANEL,
    borderWidth: 1,
    borderColor: BORDER,
    borderRadius: 14,
    padding: 18,
    marginTop: 28,
  },
  noteIcon: {
    width: 40,
    height: 40,
    borderRadius: 10,
    backgroundColor: "rgba(242,201,76,0.12)",
    alignItems: "center",
    justifyContent: "center",
  },
  noteTextWrap: { flex: 1 },
  noteTitle: { fontFamily: "InterSemiBold", fontSize: 14, color: CLOUD, marginBottom: 2 },
  noteBody: { fontFamily: "Inter", fontSize: 13, color: GRAY, lineHeight: 20 },
});
