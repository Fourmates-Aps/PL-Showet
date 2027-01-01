// eslint-disable-next-line no-restricted-imports -- mirrors the web Præmier screen, which styles RN primitives directly.
import { Image, Linking, Pressable, ScrollView, Text, useWindowDimensions, View } from "react-native";
import { StyleSheet } from "react-native-unistyles";
import { IconAlertSquareRounded, IconExternalLink, IconTrophy } from "@tabler/icons-react-native";
import { FixturesMainPrize, useFixturesMainPrizes, useFixturesRoundPrizes, useFixturesSeasons } from "@/api/fixtures";
import { isIOS } from "@/utils/isIOS";
import { BORDER, CLOUD, DARK, GOLD, GRAY, PANEL, WELL, gold } from "@/components/fixtures/palette";
import { announcedPrizes } from "@/utils/announcedPrizes";

/**
 * Native twin of `fixtures/prizes.web.tsx`.
 *
 * Same podium cards, same round-prize rows, same admin-editable data and the same
 * "Kommer snart" until prizes are announced. The Apple disclaimer below is the only addition: App
 * Store review requires a sweepstakes to state Apple is not involved, so it
 * shows on iOS only, carried over from the screen this replaces.
 */

// Podium accent per placement.
const RANK_COLORS: Record<number, string> = { 1: "#F2C94C", 2: "#C4CBD4", 3: "#CD8B54" };

const openLink = (url?: string | null) => {
  if (url) Linking.openURL(url).catch(() => {});
};

const PrizeCard = ({ prize, isDesktop }: { prize: FixturesMainPrize; isDesktop: boolean }) => {
  const accent = RANK_COLORS[prize.rank] ?? GOLD;
  return (
    <Pressable style={[styles.prizeCard, isDesktop && styles.prizeCardDesktop]} disabled={!prize.link} onPress={() => openLink(prize.link)}>
      <View style={[styles.rankBadge, { backgroundColor: accent }]}>
        <Text style={styles.rankBadgeText}>{prize.rank}</Text>
      </View>
      <View style={styles.prizeImageWrap}>
        {prize.image ? (
          <Image source={{ uri: prize.image }} style={styles.prizeImage} resizeMode="contain" />
        ) : (
          <IconTrophy size={56} color={accent} />
        )}
      </View>
      <View style={styles.prizeBody}>
        <Text style={styles.prizePlace}>{prize.rank}. PLADS</Text>
        <Text style={styles.prizeName} numberOfLines={2}>
          {prize.name}
        </Text>
        <View style={styles.prizeFooter}>
          <Text style={[styles.prizeValue, { color: accent }]}>{prize.price}</Text>
          {!!prize.link && (
            <View style={styles.prizeLink}>
              <Text style={styles.prizeLinkText}>Se præmien</Text>
              <IconExternalLink size={13} color={GRAY} />
            </View>
          )}
        </View>
      </View>
    </Pressable>
  );
};

export default function FixturesPrizes() {
  const { width } = useWindowDimensions();
  const isDesktop = width >= 900;
  const { data: roundPrizes } = useFixturesRoundPrizes();
  const { data: mainPrizes, isLoading } = useFixturesMainPrizes();
  const { data: seasons } = useFixturesSeasons();
  const seasonName = seasons?.find((s) => s.active)?.name;

  // Edited in the admin panel. Nothing announced yet reads "Kommer snart".
  const prizes = announcedPrizes(mainPrizes);

  return (
    <ScrollView style={styles.page} contentContainerStyle={styles.pageContent} showsVerticalScrollIndicator={false}>
      <View style={[styles.inner, isDesktop && styles.innerDesktop]}>
        <Text style={styles.breadcrumb}>PROFIL / FIXTURES / PRÆMIER</Text>
        {/* No-break space: a phone wraps before the season name, not inside it. */}
        <Text style={styles.h1}>Fixtures-præmier {seasonName?.replace(" ", "\u00A0")}</Text>
        <Text style={styles.subtitle}>De tre bedste i den samlede stilling når sæsonen er slut, vinder følgende præmier!</Text>

        {prizes.length > 0 ? (
          <View style={[styles.prizeGrid, isDesktop && styles.prizeGridDesktop]}>
            {prizes.map((p) => (
              <PrizeCard key={p.id} prize={p} isDesktop={isDesktop} />
            ))}
          </View>
        ) : (
          !isLoading && (
            <View style={styles.comingSoon}>
              <IconTrophy size={34} color={GOLD} />
              <Text style={styles.comingSoonText}>Kommer snart</Text>
            </View>
          )
        )}

        {!!roundPrizes && roundPrizes.length > 0 && (
          <>
            <Text style={styles.sectionTitle}>{seasonName ? `Rundepræmier · ${seasonName}` : "Rundepræmier"}</Text>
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
                        <Text style={styles.roundLinkText}>Se præmien</Text>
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

  comingSoon: {
    alignItems: "center",
    gap: 12,
    backgroundColor: PANEL,
    borderWidth: 1,
    borderColor: BORDER,
    borderRadius: 16,
    paddingVertical: 44,
    paddingHorizontal: 20,
    marginBottom: 12,
  },
  comingSoonText: { fontFamily: "Anton", fontSize: 24, color: CLOUD },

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
    backgroundColor: WELL,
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
    backgroundColor: gold(0.12),
    alignItems: "center",
    justifyContent: "center",
  },
  roundNumText: { fontFamily: "Anton", fontSize: 13, color: GOLD },
  roundImage: {
    width: 52,
    height: 52,
    borderRadius: 10,
    backgroundColor: WELL,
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
    backgroundColor: gold(0.12),
    alignItems: "center",
    justifyContent: "center",
  },
  noteTextWrap: { flex: 1 },
  noteTitle: { fontFamily: "InterSemiBold", fontSize: 14, color: CLOUD, marginBottom: 2 },
  noteBody: { fontFamily: "Inter", fontSize: 13, color: GRAY, lineHeight: 20 },
});
