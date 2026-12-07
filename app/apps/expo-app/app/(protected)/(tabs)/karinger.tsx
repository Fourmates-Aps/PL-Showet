// eslint-disable-next-line no-restricted-imports -- winners list styles RN primitives directly (matches sibling screens).
import { ScrollView, Text, View } from "react-native";
import { StyleSheet } from "react-native-unistyles";
import { LinearGradient } from "expo-linear-gradient";
import { IconCrown } from "@tabler/icons-react-native";
import { usePlayerVoteWinners } from "@/api/fixtures";
import { BrandedLoader } from "@/components/BrandedLoader";
import { getClub } from "@/utils/getClub";
import { ClubName } from "@/types/club";
import { PlayerVoteWinner } from "@/types/Fixtures";

/** Winner's share of the round's votes, e.g. "43%". Counts aren't shown publicly. */
const votePct = (winner: PlayerVoteWinner) => {
  const total = Number((winner as PlayerVoteWinner & { total_votes?: number | null }).total_votes ?? 0);
  return total > 0 ? `${Math.round((Number(winner.votes) / total) * 100)}%` : "–";
};

const Badge = ({ winner, size }: { winner: PlayerVoteWinner; size: number }) => {
  const club = getClub(winner.club as ClubName);
  const gradient = (club.colors.background ?? [SLATE, INK]) as [string, string, ...string[]];
  return (
    <View style={{ width: size, height: size, borderRadius: 999, overflow: "hidden", alignItems: "center", justifyContent: "center" }}>
      <LinearGradient colors={gradient} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={StyleSheet.absoluteFillObject} />
      <Text style={{ fontFamily: "Anton", fontSize: size * 0.4, color: club.colors.foreground }}>{winner.jersey_number ?? "–"}</Text>
    </View>
  );
};

const FeaturedWinner = ({ winner }: { winner: PlayerVoteWinner }) => (
  <View style={styles.featured}>
    <LinearGradient
      colors={["rgba(232,198,90,0.14)", "rgba(232,198,90,0)"]}
      start={{ x: 0.5, y: 0 }}
      end={{ x: 0.5, y: 1 }}
      style={StyleSheet.absoluteFillObject}
    />
    <View style={styles.crownRow}>
      <IconCrown size={18} color={GOLD} />
      <Text style={styles.featuredTag}>UGENS SPILLER · RUNDE {winner.round_number}</Text>
    </View>

    <View style={styles.featuredRing}>
      <Badge winner={winner} size={104} />
    </View>

    <Text style={styles.featuredName} numberOfLines={1}>
      {winner.name}
    </Text>
    <Text style={styles.featuredMeta}>
      {winner.club} · {votePct(winner)} af stemmerne
    </Text>
  </View>
);

const WinnerRow = ({ winner }: { winner: PlayerVoteWinner }) => (
  <View style={styles.row}>
    <View style={styles.rowBadgeRing}>
      <Badge winner={winner} size={44} />
    </View>
    <View style={styles.rowBody}>
      <Text style={styles.rowName} numberOfLines={1}>
        {winner.name}
      </Text>
      <Text style={styles.rowMeta} numberOfLines={1}>
        Runde {winner.round_number} · {winner.club}
      </Text>
    </View>
    <View style={styles.rowVotes}>
      <Text style={styles.rowVotesNum}>{votePct(winner)}</Text>
      <Text style={styles.rowVotesLabel}>af stemmerne</Text>
    </View>
  </View>
);

export default function Karinger() {
  const { data: winners = [], isLoading } = usePlayerVoteWinners();

  if (isLoading) {
    return (
      <View style={[styles.page, styles.center]}>
        <BrandedLoader size={84} label="Henter kåringer" />
      </View>
    );
  }

  const [latest, ...previous] = winners;

  return (
    <ScrollView style={styles.page} contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
      <View style={styles.inner}>
        <Text style={styles.kicker}>KÅRINGER</Text>
        <Text style={styles.title}>Ugens spillere</Text>
        <Text style={styles.sub}>Vinderne af afstemningen om ugens spiller, runde for runde.</Text>

        {!latest ? (
          <View style={styles.empty}>
            <Text style={styles.emptyText}>Ingen kåringer endnu. Den første vinder kåres, når ugens afstemning lukker.</Text>
          </View>
        ) : (
          <>
            <FeaturedWinner winner={latest} />

            {previous.length > 0 && (
              <>
                <Text style={styles.sectionTitle}>Tidligere vindere</Text>
                <View style={styles.list}>
                  {previous.map((w) => (
                    <WinnerRow key={w.round_id} winner={w} />
                  ))}
                </View>
              </>
            )}
          </>
        )}
      </View>
    </ScrollView>
  );
}

const INK = "#0E0A16";
const SLATE = "#171320";
const GOLD = "#E8C65A";
const CLOUD = "#F5F3F8";
const MUTED = "#9A93A6";
const GOLD_BORDER = "rgba(232,198,90,0.38)";
const BORDER = "rgba(255,255,255,0.08)";

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: INK },
  center: { alignItems: "center", justifyContent: "center", minHeight: 400 },
  content: { flexGrow: 1, paddingBottom: 96 },
  inner: { paddingHorizontal: 16, paddingTop: 20, gap: 6, maxWidth: 680, width: "100%", alignSelf: "center" },

  kicker: { fontFamily: "InterSemiBold", fontSize: 11, letterSpacing: 1.4, color: GOLD },
  title: { fontFamily: "Anton", fontSize: 26, color: CLOUD, letterSpacing: 0.3 },
  sub: { fontFamily: "Inter", fontSize: 13.5, lineHeight: 20, color: MUTED, marginBottom: 16 },

  // Featured (crowned) winner
  featured: {
    alignItems: "center",
    paddingVertical: 26,
    paddingHorizontal: 20,
    borderRadius: 22,
    overflow: "hidden",
    backgroundColor: "#1C1726",
    borderWidth: 1,
    borderColor: GOLD_BORDER,
    _web: { boxShadow: "0 20px 46px -22px rgba(0,0,0,0.85)" as never },
  },
  crownRow: { flexDirection: "row", alignItems: "center", gap: 8, marginBottom: 16 },
  featuredTag: { fontFamily: "InterSemiBold", fontSize: 11, letterSpacing: 1.2, color: GOLD },
  featuredRing: {
    width: 120,
    height: 120,
    borderRadius: 999,
    borderWidth: 3,
    borderColor: GOLD,
    backgroundColor: INK,
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
    marginBottom: 14,
  },
  featuredName: { fontFamily: "Anton", fontSize: 24, color: CLOUD, letterSpacing: 0.4, textAlign: "center" },
  featuredMeta: { fontFamily: "Inter", fontSize: 13, color: MUTED, marginTop: 4, textAlign: "center" },

  // Previous winners
  sectionTitle: { fontFamily: "Anton", fontSize: 18, color: CLOUD, marginTop: 24, marginBottom: 12 },
  list: { gap: 10 },
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
    padding: 12,
    borderRadius: 16,
    backgroundColor: SLATE,
    borderWidth: 1,
    borderColor: BORDER,
  },
  rowBadgeRing: {
    width: 52,
    height: 52,
    borderRadius: 999,
    borderWidth: 2,
    borderColor: CLOUD,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: INK,
  },
  rowBody: { flex: 1, gap: 2 },
  rowName: { fontFamily: "Anton", fontSize: 17, color: CLOUD, letterSpacing: 0.3 },
  rowMeta: { fontFamily: "Inter", fontSize: 12.5, color: MUTED },
  rowVotes: { alignItems: "flex-end" },
  rowVotesNum: { fontFamily: "Anton", fontSize: 20, color: GOLD },
  rowVotesLabel: { fontFamily: "Inter", fontSize: 11, color: MUTED },

  empty: { marginTop: 24, padding: 24, borderRadius: 18, borderWidth: 1, borderColor: GOLD_BORDER, backgroundColor: "rgba(20,15,30,0.5)" },
  emptyText: { fontFamily: "Inter", fontSize: 14, lineHeight: 21, color: MUTED, textAlign: "center" },
});
