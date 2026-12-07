import { useEffect, useMemo, useState } from "react";
// eslint-disable-next-line no-restricted-imports -- vote grid styles RN primitives directly (matches sibling screens).
import { FlatList, Pressable, ScrollView, Text, TextInput, useWindowDimensions, View } from "react-native";
import { StyleSheet } from "react-native-unistyles";
import { LinearGradient } from "expo-linear-gradient";
import { Redirect } from "expo-router";
import { useSelector } from "@/redux";
import { userSelectors } from "@/redux/user.slice";
import { useActivePlayerVoteRound, useCastPlayerVote, useRoundPlayerVote } from "@/api/fixtures";
import { BrandedLoader } from "@/components/BrandedLoader";
import { BackButton } from "@/components/BackButton";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { getClub } from "@/utils/getClub";
import { ClubName } from "@/types/club";
import { PlayerVoteStat } from "@/types/Fixtures";

const DESKTOP = 900;
const POSITION_ORDER = ["Målmand", "Forsvar", "Midtbane", "Angriber"];

const Chip = ({ label, active, onPress }: { label: string; active: boolean; onPress: () => void }) => (
  <Pressable style={[styles.chip, active && styles.chipActive]} onPress={onPress} accessibilityRole="button">
    <Text style={[styles.chipText, active && styles.chipTextActive]} numberOfLines={1}>
      {label}
    </Text>
  </Pressable>
);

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
        {player.club}
        {player.position ? ` · ${player.position}` : ""}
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

// Top-3 podium. Winner is the big card; 2nd and 3rd sit smaller in a row below.
// No player photos (brand rule) — club gradient + jersey number, as the grid uses.
const RANK_COLORS: Record<number, string> = { 1: "#DADC9D", 2: "#C9CDD6", 3: "#CD9B6A" };

const PodiumCard = ({ player, rank, total, big }: { player: PlayerVoteStat; rank: number; total: number; big?: boolean }) => {
  const club = getClub(player.club as ClubName);
  const gradient = (club.colors.background ?? [SLATE, INK]) as [string, string, ...string[]];
  const votes = Number(player.votes ?? 0);
  const share = total > 0 ? Math.round((votes / total) * 100) : 0;
  const accent = RANK_COLORS[rank] ?? GOLD;
  return (
    <View style={[styles.podCard, big ? styles.podCardBig : styles.podCardSmall, { borderColor: accent }]}>
      <View style={[styles.podRank, { backgroundColor: accent }]}>
        <Text style={styles.podRankText}>{rank}</Text>
      </View>
      <View style={[styles.podBadge, big && styles.podBadgeBig]}>
        <LinearGradient colors={gradient} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={StyleSheet.absoluteFillObject} />
        <Text style={[styles.podBadgeNum, big && styles.podBadgeNumBig, { color: club.colors.foreground }]}>{player.jersey_number ?? "–"}</Text>
      </View>
      <Text style={[styles.podName, big && styles.podNameBig]} numberOfLines={1}>
        {player.name}
      </Text>
      <Text style={styles.podClub} numberOfLines={1}>
        {player.club}
        {player.position ? ` · ${player.position}` : ""}
      </Text>
      {/* Share only — vote counts aren't shown publicly. */}
      <Text style={[styles.podVotes, { color: accent }]}>{share}%</Text>
    </View>
  );
};

const Podium = ({ top3, total, open }: { top3: PlayerVoteStat[]; total: number; open: boolean }) => {
  if (top3.length === 0 || total <= 0) return null;
  const [first, second, third] = top3;
  return (
    <View style={styles.podium}>
      <Text style={styles.podiumTitle}>{open ? "🏆 Fører lige nu" : "🏆 Top 3"}</Text>
      <PodiumCard player={first} rank={1} total={total} big />
      {(second || third) && (
        <View style={styles.podRow}>
          {second ? <PodiumCard player={second} rank={2} total={total} /> : <View style={styles.podCardSmall} />}
          {third ? <PodiumCard player={third} rank={3} total={total} /> : <View style={styles.podCardSmall} />}
        </View>
      )}
    </View>
  );
};

export default function PlayerVote() {
  const { width } = useWindowDimensions();
  const isDesktop = width >= DESKTOP;
  const columns = isDesktop ? 3 : 2;
  // Shared route = no app top bar, so clear the status bar ourselves.
  const insets = useSafeAreaInsets();

  // Voting is members-only. /hairplant is public, but this subroute asks
  // signed-out visitors to log in first. (Selectors are hooks — declared up here
  // with the rest; the redirect itself fires below, after every hook has run.)
  const isSignedIn = useSelector(userSelectors.selectIsSignedIn);
  const onboarded = useSelector(userSelectors.selectDidCompleteOnboarding);
  const canVote = isSignedIn && onboarded;

  const { data: voteRound } = useActivePlayerVoteRound();
  const roundId = voteRound?.roundId;
  const open = !!voteRound?.open;
  const closesAt = voteRound?.closesAt ?? null;

  const { data: players = [], isLoading } = useRoundPlayerVote(roundId);
  const cast = useCastPlayerVote(roundId);

  const total = useMemo(() => players.reduce((sum, p) => sum + Number(p.votes ?? 0), 0), [players]);

  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    if (!open || !closesAt) return;
    const i = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(i);
  }, [open, closesAt]);
  const countdown = useMemo(() => {
    if (!open || !closesAt) return null;
    const ms = new Date(closesAt).getTime() - now;
    if (ms <= 0) return null;
    const h = Math.floor(ms / 3_600_000);
    const m = Math.floor((ms % 3_600_000) / 60_000);
    const s = Math.floor((ms % 60_000) / 1000);
    return h > 0 ? `Lukker om ${h}t ${m}m ${s}s` : `Lukker om ${m}m ${s}s`;
  }, [open, closesAt, now]);

  // Filters
  const [search, setSearch] = useState("");
  const [club, setClub] = useState<string | null>(null);
  const [position, setPosition] = useState<string | null>(null);

  const clubs = useMemo(() => Array.from(new Set(players.map((p) => p.club).filter(Boolean))).sort(), [players]);
  const positions = useMemo(() => {
    const present = new Set(players.map((p) => p.position).filter((v): v is string => !!v));
    return POSITION_ORDER.filter((p) => present.has(p)).concat(Array.from(present).filter((p) => !POSITION_ORDER.includes(p)));
  }, [players]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return players.filter(
      (p) => (!club || p.club === club) && (!position || p.position === position) && (!q || p.name.toLowerCase().includes(q)),
    );
  }, [players, club, position, search]);

  // Top 3 by votes (ties → higher first, then name). Ignores the search/club
  // filters: the podium always reflects the real leaders, not the filtered view.
  const top3 = useMemo(
    () =>
      [...players]
        .sort((a, b) => Number(b.votes ?? 0) - Number(a.votes ?? 0) || a.name.localeCompare(b.name))
        .slice(0, 3),
    [players],
  );

  // All hooks have run above — safe to bail out here. Signed-out visitors who
  // reach the vote page are sent to log in.
  if (!canVote) return <Redirect href="/auth" />;

  if (roundId && isLoading) {
    return (
      <View style={[styles.page, styles.center]}>
        <BrandedLoader size={84} label="Henter kandidater" />
      </View>
    );
  }

  // Voting window has closed — don't show the (stale) players or votes; make it
  // clear nobody can vote right now.
  if (roundId && !open) {
    return (
      <ScrollView
        style={styles.page}
        contentContainerStyle={[styles.content, isDesktop && styles.contentDesktop, { paddingTop: insets.top }]}
        showsVerticalScrollIndicator={false}
      >
        <View style={[styles.inner, isDesktop && styles.innerDesktop]}>
          <BackButton inline />
          <Text style={styles.kicker}>UGENS SPILLER</Text>
          <Text style={styles.title}>{total > 0 ? "Rundens resultat" : "Stem på ugens spiller"}</Text>
          <Podium top3={top3} total={total} open={false} />
          <View style={styles.closedCard}>
            <Text style={styles.closedBadge}>LUKKET</Text>
            <Text style={styles.closedTitle}>Afstemningen er lukket</Text>
            <Text style={styles.closedBody}>
              {total > 0
                ? "Afstemningen for denne runde er afsluttet. Her er top 3 — kom tilbage, når næste runde åbner."
                : "Afstemningen for denne runde er afsluttet, og du kan ikke stemme lige nu. Kom tilbage, når næste runde åbner."}
            </Text>
          </View>
        </View>
      </ScrollView>
    );
  }

  const header = (
    <View style={[styles.inner, isDesktop && styles.innerDesktop]}>
      <BackButton inline />
      <Text style={styles.kicker}>UGENS SPILLER</Text>
      <Text style={styles.title}>Stem på ugens spiller</Text>
      <Text style={styles.sub}>
        {open ? "Vælg spilleren der imponerede mest i ugens runde." : "Afstemningen er lukket — se resultatet herunder."}
      </Text>
      {countdown ? <Text style={styles.countdown}>⏳ {countdown}</Text> : null}

      <Podium top3={top3} total={total} open={open} />

      {players.length > 0 && (
        <View style={styles.filters}>
          <TextInput
            style={styles.search}
            placeholder="Søg spiller…"
            placeholderTextColor={MUTED}
            value={search}
            onChangeText={setSearch}
            returnKeyType="search"
          />
          <View style={styles.chipRow}>
            <Chip label="Alle klubber" active={!club} onPress={() => setClub(null)} />
            {clubs.map((c) => (
              <Chip key={c} label={c} active={club === c} onPress={() => setClub(club === c ? null : c)} />
            ))}
          </View>
          {positions.length > 0 && (
            <View style={styles.chipRow}>
              <Chip label="Alle positioner" active={!position} onPress={() => setPosition(null)} />
              {positions.map((p) => (
                <Chip key={p} label={p} active={position === p} onPress={() => setPosition(position === p ? null : p)} />
              ))}
            </View>
          )}
        </View>
      )}

      {players.length === 0 && (
        <View style={styles.empty}>
          <Text style={styles.emptyText}>Afstemningen åbner, når rundens kampe er spillet. Kom tilbage efter runden.</Text>
        </View>
      )}
      {players.length > 0 && filtered.length === 0 && (
        <View style={styles.empty}>
          <Text style={styles.emptyText}>Ingen spillere matcher dine filtre.</Text>
        </View>
      )}
    </View>
  );

  return (
    <FlatList
      key={`cols-${columns}`}
      style={styles.page}
      data={filtered}
      keyExtractor={(p) => p.player_id}
      numColumns={columns}
      columnWrapperStyle={styles.column}
      ListHeaderComponent={header}
      contentContainerStyle={[styles.content, isDesktop && styles.contentDesktop, { paddingTop: insets.top }]}
      showsVerticalScrollIndicator={false}
      renderItem={({ item }) => (
        <PlayerCard player={item} total={total} open={open} columns={columns} onVote={() => open && cast.mutate({ playerId: item.player_id })} />
      )}
    />
  );
}

const INK = "#0E0A16";
const SLATE = "#1E3233";
const GOLD = "#DADC9D";
const CLOUD = "#F5F3F8";
const MUTED = "#9A93A6";
const GOLD_BORDER = "rgba(218,220,157,0.32)";
const BORDER = "rgba(255,255,255,0.08)";

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: INK },
  center: { alignItems: "center", justifyContent: "center", minHeight: 400 },
  content: { flexGrow: 1, paddingBottom: 96, paddingHorizontal: 16, gap: 12 },
  contentDesktop: { maxWidth: 1000, width: "100%", alignSelf: "center", paddingHorizontal: 40 },
  column: { gap: 12 },

  inner: { paddingTop: 20, gap: 6, marginHorizontal: -0 },
  innerDesktop: {},

  kicker: { fontFamily: "InterSemiBold", fontSize: 11, letterSpacing: 1.4, color: GOLD },
  title: { fontFamily: "Anton", fontSize: 26, color: CLOUD, letterSpacing: 0.3 },
  sub: { fontFamily: "Inter", fontSize: 13.5, lineHeight: 20, color: MUTED },
  countdown: { fontFamily: "InterSemiBold", fontSize: 13, color: GOLD, marginTop: 4 },

  // Top 3 podium
  podium: { gap: 10, marginTop: 16 },
  podiumTitle: { fontFamily: "Anton", fontSize: 18, color: GOLD, letterSpacing: 0.5 },
  podRow: { flexDirection: "row", gap: 10 },
  podCard: {
    backgroundColor: SLATE,
    borderWidth: 1.5,
    borderRadius: 16,
    paddingHorizontal: 12,
    alignItems: "center",
    gap: 5,
    overflow: "hidden",
  },
  podCardBig: { paddingVertical: 20 },
  podCardSmall: { flex: 1, paddingVertical: 14 },
  podRank: {
    position: "absolute",
    top: 10,
    left: 10,
    width: 24,
    height: 24,
    borderRadius: 999,
    alignItems: "center",
    justifyContent: "center",
  },
  podRankText: { fontFamily: "Anton", fontSize: 13, color: INK },
  podBadge: { width: 52, height: 52, borderRadius: 999, overflow: "hidden", alignItems: "center", justifyContent: "center" },
  podBadgeBig: { width: 74, height: 74 },
  podBadgeNum: { fontFamily: "Anton", fontSize: 20 },
  podBadgeNumBig: { fontSize: 32 },
  podName: { fontFamily: "InterSemiBold", fontSize: 14, color: CLOUD, textAlign: "center" },
  podNameBig: { fontFamily: "Anton", fontSize: 21, letterSpacing: 0.3, color: CLOUD },
  podClub: { fontFamily: "Inter", fontSize: 11.5, color: MUTED, textAlign: "center" },
  podVotes: { fontFamily: "InterSemiBold", fontSize: 12.5, marginTop: 1 },

  filters: { gap: 10, marginTop: 14, marginBottom: 2 },
  search: {
    fontFamily: "Inter",
    fontSize: 14,
    color: CLOUD,
    backgroundColor: SLATE,
    borderWidth: 1,
    borderColor: BORDER,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 10,
    _web: { outlineStyle: "none" as never },
  },
  // Wrap to multiple rows instead of horizontal scroll — rows grow/shrink with width.
  chipRow: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  chip: {
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: BORDER,
    backgroundColor: SLATE,
    _web: { cursor: "pointer" as never },
  },
  chipActive: { backgroundColor: GOLD, borderColor: GOLD },
  chipText: { fontFamily: "InterSemiBold", fontSize: 12.5, color: MUTED },
  chipTextActive: { color: INK },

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
  cardMobile: { flex: 1, maxWidth: "48%" },
  cardDesktop: { flex: 1, maxWidth: "32%" },
  cardSelected: { borderColor: GOLD, backgroundColor: "#24423F", _web: { boxShadow: "0 0 0 1px rgba(218,220,157,0.45)" as never } },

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
    width: 72,
    height: 72,
    borderRadius: 999,
    borderWidth: 3,
    borderColor: CLOUD,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 12,
    backgroundColor: INK,
  },
  badge: { width: 60, height: 60, borderRadius: 999, overflow: "hidden", alignItems: "center", justifyContent: "center" },
  badgeNum: { fontFamily: "Anton", fontSize: 24, letterSpacing: 0.5 },

  name: { fontFamily: "Anton", fontSize: 17, color: CLOUD, letterSpacing: 0.3, textAlign: "center" },
  pos: { fontFamily: "Inter", fontSize: 12, color: MUTED, marginTop: 2, textAlign: "center" },

  shareWrap: { flexDirection: "row", alignItems: "center", gap: 8, marginTop: 10, width: "100%", zIndex: 2 },
  shareTrack: { flex: 1, height: 6, borderRadius: 999, backgroundColor: "rgba(255,255,255,0.1)", overflow: "hidden" },
  shareFill: { height: "100%", borderRadius: 999, backgroundColor: GOLD },
  shareText: { fontFamily: "InterSemiBold", fontSize: 12, color: GOLD, minWidth: 34, textAlign: "right" },

  empty: { marginTop: 24, padding: 24, borderRadius: 18, borderWidth: 1, borderColor: GOLD_BORDER, backgroundColor: "rgba(20,15,30,0.5)" },
  emptyText: { fontFamily: "Inter", fontSize: 14, lineHeight: 21, color: MUTED, textAlign: "center" },

  // Voting-closed state
  closedCard: {
    marginTop: 24,
    padding: 28,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: GOLD_BORDER,
    backgroundColor: "rgba(20,15,30,0.5)",
    alignItems: "center",
    gap: 10,
  },
  closedBadge: {
    fontFamily: "InterSemiBold",
    fontSize: 11,
    letterSpacing: 1.4,
    color: INK,
    backgroundColor: GOLD,
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 4,
    overflow: "hidden",
  },
  closedTitle: { fontFamily: "Anton", fontSize: 22, color: CLOUD, letterSpacing: 0.3, textAlign: "center" },
  closedBody: { fontFamily: "Inter", fontSize: 14, lineHeight: 21, color: MUTED, textAlign: "center", maxWidth: 420 },
});
