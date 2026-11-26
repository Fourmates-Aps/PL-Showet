import { useMemo } from "react";
// eslint-disable-next-line no-restricted-imports -- vote grid styles RN primitives directly (matches sibling screens).
import { Pressable, ScrollView, Text, useWindowDimensions, View } from "react-native";
import { StyleSheet } from "react-native-unistyles";
import { LinearGradient } from "expo-linear-gradient";
import { useActivePlayerVoteRound, useCastPlayerVote, useRoundPlayerVote } from "@/api/fixtures";
import { BrandedLoader } from "@/components/BrandedLoader";
import { getClub } from "@/utils/getClub";
import { ClubName } from "@/types/club";
import { PlayerVoteStat } from "@/types/Fixtures";

const DESKTOP = 900;

const PlayerCard = ({
  player,
  total,
  open,
  columns,
  onVote,
}: {
  player: PlayerVoteStat;
  total: number;
  open: boolean;
  columns: number;
  onVote: () => void;
}) => {
  const club = getClub(player.club as ClubName);
  const gradient = (club.colors.background ?? [SLATE, INK]) as [string, string, ...string[]];
  const votes = Number(player.votes ?? 0);
  const share = total > 0 ? Math.round((votes / total) * 100) : 0;
  const showShare = (player.is_my_pick || !open) && total > 0;

  return (
    <Pressable
      style={[styles.card, columns === 3 ? styles.cardDesktop : styles.cardMobile, player.is_my_pick && styles.cardSelected]}
      onPress={onVote}
      disabled={!open}
      accessibilityRole="button"
    >
      {player.jersey_number != null && <Text style={styles.watermark}>{player.jersey_number}</Text>}

      <View style={styles.badgeRing}>
        <View style={styles.badge}>
          <LinearGradient colors={gradient} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={StyleSheet.absoluteFillObject} />
          <Text style={[styles.badgeNum, { color: club.colors.foreground }]}>{player.jersey_number ?? "–"}</Text>
        </View>
      </View>

      <Text style={styles.name} numberOfLines={1}>
        {player.name}
      </Text>
      <Text style={styles.pos} numberOfLines={1}>
        {player.position ?? ""}
      </Text>

      {showShare && (
        <View style={styles.shareWrap}>
          <View style={styles.shareTrack}>
            <View style={[styles.shareFill, { width: `${share}%` as never }]} />
          </View>
          <Text style={styles.shareText}>{share}%</Text>
        </View>
      )}
    </Pressable>
  );
};

export default function PlayerVote() {
  const { width } = useWindowDimensions();
  const isDesktop = width >= DESKTOP;
  const columns = isDesktop ? 3 : 2;

  const { data: voteRound } = useActivePlayerVoteRound();
  const roundId = voteRound?.roundId;
  const open = !!voteRound?.open;

  const { data: players = [], isLoading } = useRoundPlayerVote(roundId);
  const cast = useCastPlayerVote(roundId);

  const total = useMemo(() => players.reduce((sum, p) => sum + Number(p.votes ?? 0), 0), [players]);

  if (roundId && isLoading) {
    return (
      <View style={[styles.page, styles.center]}>
        <BrandedLoader size={84} label="Henter kandidater" />
      </View>
    );
  }

  return (
    <ScrollView style={styles.page} contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
      <View style={[styles.inner, isDesktop && styles.innerDesktop]}>
        <Text style={styles.kicker}>UGENS SPILLER</Text>
        <Text style={styles.title}>Stem på ugens spiller</Text>
        <Text style={styles.sub}>
          {open ? "Vælg spilleren der imponerede mest i ugens kamp." : "Afstemningen er lukket — se resultatet herunder."}
        </Text>

        {players.length === 0 ? (
          <View style={styles.empty}>
            <Text style={styles.emptyText}>Afstemningen åbner snart. Kom tilbage efter ugens kamp.</Text>
          </View>
        ) : (
          <View style={styles.grid}>
            {players.map((p) => (
              <PlayerCard
                key={p.player_id}
                player={p}
                total={total}
                open={open}
                columns={columns}
                onVote={() => open && cast.mutate({ playerId: p.player_id })}
              />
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
  inner: { paddingHorizontal: 16, paddingTop: 20, gap: 6 },
  innerDesktop: { maxWidth: 1000, width: "100%", alignSelf: "center", paddingHorizontal: 40, paddingTop: 28 },

  kicker: { fontFamily: "InterSemiBold", fontSize: 11, letterSpacing: 1.4, color: GOLD },
  title: { fontFamily: "Anton", fontSize: 26, color: CLOUD, letterSpacing: 0.3 },
  sub: { fontFamily: "Inter", fontSize: 13.5, lineHeight: 20, color: MUTED, marginBottom: 14 },

  grid: { flexDirection: "row", flexWrap: "wrap", gap: 12 },
  card: {
    aspectRatio: 0.82,
    borderRadius: 18,
    overflow: "hidden",
    backgroundColor: SLATE,
    borderWidth: 1,
    borderColor: BORDER,
    alignItems: "center",
    justifyContent: "center",
    padding: 14,
    _web: { cursor: "pointer" as never },
  },
  cardMobile: { flexBasis: "47%", flexGrow: 1, minWidth: 150 },
  cardDesktop: { flexBasis: "31%", flexGrow: 1, minWidth: 220 },
  cardSelected: { borderColor: GOLD, backgroundColor: "#1F1A2B", _web: { boxShadow: "0 0 0 1px rgba(232,198,90,0.4)" as never } },

  // Big faint jersey number behind the content.
  watermark: {
    position: "absolute",
    left: 6,
    bottom: -14,
    fontFamily: "Anton",
    fontSize: 120,
    lineHeight: 120,
    color: "rgba(245,243,248,0.05)",
  },

  badgeRing: {
    width: 76,
    height: 76,
    borderRadius: 999,
    borderWidth: 3,
    borderColor: CLOUD,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 12,
    backgroundColor: INK,
  },
  badge: {
    width: 64,
    height: 64,
    borderRadius: 999,
    overflow: "hidden",
    alignItems: "center",
    justifyContent: "center",
  },
  badgeNum: { fontFamily: "Anton", fontSize: 26, letterSpacing: 0.5 },

  name: { fontFamily: "Anton", fontSize: 18, color: CLOUD, letterSpacing: 0.3, textAlign: "center" },
  pos: { fontFamily: "Inter", fontSize: 13, color: MUTED, marginTop: 2, textAlign: "center" },

  shareWrap: { flexDirection: "row", alignItems: "center", gap: 8, marginTop: 10, width: "100%", zIndex: 2 },
  shareTrack: { flex: 1, height: 6, borderRadius: 999, backgroundColor: "rgba(255,255,255,0.1)", overflow: "hidden" },
  shareFill: { height: "100%", borderRadius: 999, backgroundColor: GOLD },
  shareText: { fontFamily: "InterSemiBold", fontSize: 12, color: GOLD, minWidth: 34, textAlign: "right" },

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
