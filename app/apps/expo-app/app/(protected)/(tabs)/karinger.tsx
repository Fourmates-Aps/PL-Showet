// eslint-disable-next-line no-restricted-imports -- winners list styles RN primitives directly (matches sibling screens).
import { ScrollView, Text, View } from "react-native";
import { StyleSheet } from "react-native-unistyles";
import { LinearGradient } from "expo-linear-gradient";
import { usePlayerVoteWinners } from "@/api/fixtures";
import { BrandedLoader } from "@/components/BrandedLoader";
import { getClub } from "@/utils/getClub";
import { ClubName } from "@/types/club";
import { PlayerVoteWinner } from "@/types/Fixtures";

const WinnerCard = ({ winner, latest }: { winner: PlayerVoteWinner; latest: boolean }) => {
  const club = getClub(winner.club as ClubName);
  const gradient = (club.colors.background ?? [SLATE, INK]) as [string, string, ...string[]];

  return (
    <View style={[styles.card, latest && styles.cardLatest]}>
      <View style={styles.badgeRing}>
        <View style={styles.badge}>
          <LinearGradient colors={gradient} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={StyleSheet.absoluteFillObject} />
          <Text style={[styles.badgeNum, { color: club.colors.foreground }]}>{winner.jersey_number ?? "–"}</Text>
        </View>
      </View>

      <View style={styles.body}>
        {latest && <Text style={styles.tag}>UGENS SPILLER</Text>}
        <Text style={styles.name} numberOfLines={1}>
          {winner.name}
        </Text>
        <Text style={styles.meta} numberOfLines={1}>
          Runde {winner.round_number} · {winner.club}
        </Text>
      </View>

      <View style={styles.votes}>
        <Text style={styles.votesNum}>{winner.votes}</Text>
        <Text style={styles.votesLabel}>stemmer</Text>
      </View>
    </View>
  );
};

export default function Karinger() {
  const { data: winners = [], isLoading } = usePlayerVoteWinners();

  if (isLoading) {
    return (
      <View style={[styles.page, styles.center]}>
        <BrandedLoader size={84} label="Henter kåringer" />
      </View>
    );
  }

  return (
    <ScrollView style={styles.page} contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
      <View style={styles.inner}>
        <Text style={styles.kicker}>KÅRINGER</Text>
        <Text style={styles.title}>Ugens spillere</Text>
        <Text style={styles.sub}>Vinderne af afstemningen om ugens spiller, runde for runde.</Text>

        {winners.length === 0 ? (
          <View style={styles.empty}>
            <Text style={styles.emptyText}>Ingen kåringer endnu. Den første vinder kåres, når ugens afstemning lukker.</Text>
          </View>
        ) : (
          <View style={styles.list}>
            {winners.map((w, i) => (
              <WinnerCard key={w.round_id} winner={w} latest={i === 0} />
            ))}
          </View>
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
  sub: { fontFamily: "Inter", fontSize: 13.5, lineHeight: 20, color: MUTED, marginBottom: 14 },

  list: { gap: 10 },
  card: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
    padding: 14,
    borderRadius: 16,
    backgroundColor: SLATE,
    borderWidth: 1,
    borderColor: BORDER,
  },
  cardLatest: { borderColor: GOLD_BORDER, backgroundColor: "#1F1A2B" },

  badgeRing: {
    width: 56,
    height: 56,
    borderRadius: 999,
    borderWidth: 2.5,
    borderColor: CLOUD,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: INK,
  },
  badge: { width: 46, height: 46, borderRadius: 999, overflow: "hidden", alignItems: "center", justifyContent: "center" },
  badgeNum: { fontFamily: "Anton", fontSize: 19, letterSpacing: 0.5 },

  body: { flex: 1, gap: 2 },
  tag: { fontFamily: "InterSemiBold", fontSize: 9.5, letterSpacing: 1.2, color: GOLD },
  name: { fontFamily: "Anton", fontSize: 18, color: CLOUD, letterSpacing: 0.3 },
  meta: { fontFamily: "Inter", fontSize: 12.5, color: MUTED },

  votes: { alignItems: "flex-end" },
  votesNum: { fontFamily: "Anton", fontSize: 22, color: GOLD },
  votesLabel: { fontFamily: "Inter", fontSize: 11, color: MUTED },

  empty: {
    marginTop: 24,
    padding: 24,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: GOLD_BORDER,
    backgroundColor: "rgba(20,15,30,0.5)",
  },
  emptyText: { fontFamily: "Inter", fontSize: 14, lineHeight: 21, color: MUTED, textAlign: "center" },
});
