import { useEffect, useMemo, useState } from "react";
// eslint-disable-next-line no-restricted-imports -- mirrors the web Stillingen screen, which styles RN primitives directly.
import { Pressable, ScrollView, Text, useWindowDimensions, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { StyleSheet } from "react-native-unistyles";
import { IconChevronLeft, IconChevronRight } from "@tabler/icons-react-native";
import { router } from "expo-router";
import { useFixturesOverallLeaderboard, useFixturesRoundLeaderboard, useFixturesRounds, useFixturesStats } from "@/api/fixtures";
import { useUserProfile, useUserProfileId } from "@/api/profile";
import { Avatar } from "@/components/Avatar";
import { RefreshControl } from "@/components/RefreshControl";
import { useMediaPlayer } from "@/components/mediaPlayer/useMediaPlayer";
import { getClub } from "@/utils/getClub";
import { FixturesLeagueMember } from "@/types/Fixtures";
import { useExtractedLocalSearchParams } from "@/utils/useRouteId";
import { useSelectSeason } from "@/utils/useSelectSeason";

/**
 * Native twin of `fixtures/leaderboard.web.tsx` — the standings.
 *
 * Same segmented Samlet / Runde toggle, same round arrows, same table and the
 * same pinned "you" row when you are not on the visible page.
 *
 * Three native-only things carry over from the screen this replaces, all of them
 * invisible until used:
 *
 *   • Pull-to-refresh on the table.
 *   • Collapsing the podcast sheet on entry, so a docked episode never covers
 *     the standings.
 *   • The season picker. The site always reads the active season; the app can
 *     look back at earlier ones, and that picker used to hang off a navigation
 *     header this section no longer has — so it sits beside the toggle.
 *
 * The web pins its own row with `position: sticky`; here it is a bar laid over
 * the foot of the screen, which is what sticky resolves to at this position.
 */

const DARK = "#0E0A16";
const PANEL = "#1C1625";
const GOLD = "#F2C94C";
const GRAY = "#9CA3AF";
const CLOUD = "#FAF9FB";
const BORDER = "rgba(255,255,255,0.08)";

const MEDALS: Record<number, string> = { 1: "#F2C94C", 2: "#C4CBD4", 3: "#CD8B54" };

type Board = "overall" | "round";

const Row = ({ item, isSelf, sticky }: { item: FixturesLeagueMember & { isPlaceholder?: boolean }; isSelf?: boolean; sticky?: boolean }) => {
  const { profile, points, rank, user_id } = item;
  const club = profile?.fan_of ? getClub(profile.fan_of) : null;
  const medal = rank ? MEDALS[rank] : undefined;
  const openProfile = () => {
    if (user_id) router.push({ pathname: "/profile/[id]", params: { id: user_id } });
  };

  return (
    <Pressable
      style={[styles.row, isSelf && styles.rowSelf, sticky && styles.rowSticky]}
      onPress={openProfile}
      disabled={!user_id}
      accessibilityRole="button"
      accessibilityLabel={profile?.public_name ? `Se ${profile.public_name}s profil` : "Se profil"}
    >
      <View style={styles.rankCol}>
        <Text style={[styles.rank, medal ? { color: medal } : null]}>{rank ?? "—"}</Text>
      </View>
      <Avatar size="m" profile={profile ?? null} />
      <View style={styles.info}>
        <Text style={styles.name} numberOfLines={1}>
          {profile?.public_name ?? "—"}
          {isSelf ? "  (dig)" : ""}
        </Text>
        {!!club && (
          <Text style={styles.club} numberOfLines={1}>
            {club.name}
          </Text>
        )}
      </View>
      <Text style={styles.points}>{points ?? 0}</Text>
    </Pressable>
  );
};

export default function FixturesLeaderboard() {
  const { type = "overall" } = useExtractedLocalSearchParams() as { type?: Board };
  const board: Board = type === "round" ? "round" : "overall";
  const { width } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const isDesktop = width >= 900;

  const profileId = useUserProfileId();
  const { data: profile } = useUserProfile();
  const { collapse } = useMediaPlayer();

  /* A docked episode would otherwise sit over the pinned row. */
  useEffect(() => {
    collapse();
  }, [collapse]);

  /* The app keeps the season picker the site does not have — see the note above. */
  const { seasonId, SelectSeasonModal, SelectSeasonButton } = useSelectSeason({ shouldSetHeaderRightButton: false });

  const { data: activeRounds } = useFixturesRounds(seasonId, true);
  const { data: allRounds } = useFixturesRounds(seasonId);
  // Overall standings read the live round (which has stats); the round board can
  // be navigated across every round in the season with the < > arrows.
  const overallRound = activeRounds?.[0]?.number;
  const roundNums = useMemo(() => Array.from(new Set((allRounds ?? []).map((r) => r.number))).sort((a, b) => a - b), [allRounds]);
  const [pickedRound, setPickedRound] = useState<number | undefined>();
  useEffect(() => setPickedRound(undefined), [seasonId]);
  const shownRound = board === "round" ? (pickedRound ?? overallRound ?? roundNums[roundNums.length - 1]) : overallRound;
  const shownIdx = shownRound == null ? -1 : roundNums.indexOf(shownRound);
  const canOlderRound = shownIdx > 0;
  const canNewerRound = shownIdx >= 0 && shownIdx < roundNums.length - 1;

  const { data: stats } = useFixturesStats({ userId: profileId, seasonId });

  const overall = useFixturesOverallLeaderboard({ seasonId, roundNumber: overallRound });
  const roundBoard = useFixturesRoundLeaderboard({ seasonId, roundNumber: shownRound });
  const active = board === "round" ? roundBoard : overall;

  const members = useMemo(() => active.data?.pages?.flat() ?? [], [active.data]);

  const selfStat = useMemo(() => stats?.find((s) => s.round_number === shownRound), [stats, shownRound]);
  const selfRank = board === "round" ? selfStat?.rank : selfStat?.overall_rank;
  const selfPoints = board === "round" ? selfStat?.points : selfStat?.total_points;

  const selfRow: (FixturesLeagueMember & { isPlaceholder?: boolean }) | null = useMemo(() => {
    if (!selfRank || selfPoints == null || !profile) return null;
    return { profile, points: selfPoints, rank: selfRank, user_id: profile.id } as FixturesLeagueMember;
  }, [profile, selfRank, selfPoints]);

  const selfInList = selfRow && members.some((m) => m.user_id === profile?.id);

  return (
    <View style={styles.page}>
      <ScrollView
        contentContainerStyle={styles.pageContent}
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={false} onRefresh={active.refetch} progressViewOffset={0} />}
      >
        <View style={[styles.inner, isDesktop && styles.innerDesktop]}>
          <Text style={styles.breadcrumb}>PROFIL / FIXTURES / STILLINGEN</Text>
          <Text style={styles.h1}>Stillingen</Text>
          <Text style={styles.subtitle}>Se hvor du ligger — samlet for sæsonen eller for den aktuelle runde.</Text>

          {/* Segmented toggle */}
          <View style={styles.controlRow}>
            <View style={styles.segment}>
              {(["overall", "round"] as Board[]).map((b) => {
                const activeSeg = board === b;
                return (
                  <Pressable
                    key={b}
                    style={[styles.segmentBtn, activeSeg && styles.segmentBtnActive]}
                    onPress={() => router.replace({ pathname: "/fixtures/leaderboard", params: { type: b } })}
                  >
                    <Text style={[styles.segmentText, activeSeg && styles.segmentTextActive]}>{b === "overall" ? "Samlet" : "Runde"}</Text>
                  </Pressable>
                );
              })}
            </View>

            <View style={styles.seasonBtn}>
              <SelectSeasonButton />
            </View>
          </View>

          {/* Round picker (round board only) */}
          {board === "round" && (
            <View style={styles.roundNav}>
              <Pressable
                style={[styles.roundNavBtn, !canOlderRound && styles.roundNavBtnOff]}
                disabled={!canOlderRound}
                onPress={() => setPickedRound(roundNums[shownIdx - 1])}
                accessibilityRole="button"
                accessibilityLabel="Forrige runde"
              >
                <IconChevronLeft size={18} color={canOlderRound ? CLOUD : "rgba(250,249,251,0.3)"} />
              </Pressable>
              <Text style={styles.roundNavLabel}>Runde {shownRound ?? "—"}</Text>
              <Pressable
                style={[styles.roundNavBtn, !canNewerRound && styles.roundNavBtnOff]}
                disabled={!canNewerRound}
                onPress={() => setPickedRound(roundNums[shownIdx + 1])}
                accessibilityRole="button"
                accessibilityLabel="Næste runde"
              >
                <IconChevronRight size={18} color={canNewerRound ? CLOUD : "rgba(250,249,251,0.3)"} />
              </Pressable>
            </View>
          )}

          {/* Table */}
          <View style={styles.table}>
            <View style={styles.tableHead}>
              <Text style={[styles.headCell, styles.headRank]}>#</Text>
              <Text style={[styles.headCell, styles.headName]}>Spiller</Text>
              <Text style={[styles.headCell, styles.headPoints]}>Point</Text>
            </View>

            {members.length === 0 ? (
              <View style={styles.empty}>
                <Text style={styles.emptyText}>Ingen resultater endnu. Afgiv dit bud for at komme på stillingen!</Text>
              </View>
            ) : (
              members.map((m, i) => <Row key={`${board}-${m.user_id ?? i}`} item={m} isSelf={m.user_id === profile?.id} />)
            )}

            {active.hasNextPage && (
              <Pressable style={styles.loadMore} onPress={() => active.fetchNextPage()} disabled={active.isFetching}>
                <Text style={styles.loadMoreText}>{active.isFetching ? "Henter…" : "Vis flere"}</Text>
              </Pressable>
            )}
          </View>
        </View>
      </ScrollView>

      {/* Pinned own row */}
      {selfRow && !selfInList && (
        <View style={[styles.stickyWrap, { paddingBottom: insets.bottom }]}>
          <View style={[styles.inner, isDesktop && styles.innerDesktop, styles.stickyInner]}>
            <Row item={selfRow} isSelf sticky />
          </View>
        </View>
      )}

      <SelectSeasonModal />
    </View>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: DARK },
  pageContent: { flexGrow: 1, paddingBottom: 120 },
  inner: { paddingHorizontal: 20, paddingTop: 24 },
  innerDesktop: { paddingHorizontal: 40, paddingTop: 28 },
  breadcrumb: { fontFamily: "InterSemiBold", fontSize: 11, letterSpacing: 1.5, color: GOLD, marginBottom: 10 },
  h1: { fontFamily: "Anton", fontSize: 32, color: CLOUD, marginBottom: 10 },
  subtitle: { fontFamily: "Inter", fontSize: 14, color: GRAY, lineHeight: 22, marginBottom: 22, maxWidth: 560 },

  controlRow: { flexDirection: "row", alignItems: "center", gap: 10, marginBottom: 20 },
  segment: {
    flexDirection: "row",
    backgroundColor: PANEL,
    borderWidth: 1,
    borderColor: BORDER,
    borderRadius: 12,
    padding: 4,
    alignSelf: "flex-start",
  },
  segmentBtn: { paddingVertical: 8, paddingHorizontal: 22, borderRadius: 9 },
  segmentBtnActive: { backgroundColor: GOLD },
  segmentText: { fontFamily: "InterSemiBold", fontSize: 13, color: GRAY, letterSpacing: 0.3 },
  segmentTextActive: { color: DARK },
  seasonBtn: {
    width: 44,
    height: 44,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: BORDER,
    backgroundColor: PANEL,
    alignItems: "center",
    justifyContent: "center",
  },

  roundNav: {
    flexDirection: "row",
    alignItems: "center",
    alignSelf: "flex-start",
    gap: 6,
    backgroundColor: PANEL,
    borderWidth: 1,
    borderColor: BORDER,
    borderRadius: 999,
    paddingVertical: 6,
    paddingHorizontal: 8,
    marginBottom: 20,
  },
  roundNavBtn: { width: 34, height: 34, borderRadius: 999, alignItems: "center", justifyContent: "center" },
  roundNavBtnOff: { opacity: 0.4 },
  roundNavLabel: { fontFamily: "InterSemiBold", fontSize: 14, color: CLOUD, minWidth: 96, textAlign: "center" },

  table: {
    backgroundColor: PANEL,
    borderWidth: 1,
    borderColor: BORDER,
    borderRadius: 16,
    overflow: "hidden",
  },
  tableHead: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderBottomWidth: 1,
    borderBottomColor: BORDER,
    gap: 12,
  },
  headCell: { fontFamily: "InterSemiBold", fontSize: 10, letterSpacing: 1.2, color: GRAY, textTransform: "uppercase" },
  headRank: { width: 32, textAlign: "center" },
  headName: { flex: 1 },
  headPoints: { width: 60, textAlign: "right" },

  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderBottomWidth: 1,
    borderBottomColor: "rgba(255,255,255,0.04)",
  },
  rowSelf: { backgroundColor: "rgba(242,201,76,0.08)" },
  rowSticky: { borderBottomWidth: 0 },
  rankCol: { width: 32, alignItems: "center" },
  rank: { fontFamily: "Anton", fontSize: 16, color: CLOUD },
  info: { flex: 1, minWidth: 0 },
  name: { fontFamily: "InterSemiBold", fontSize: 14, color: CLOUD },
  club: { fontFamily: "Inter", fontSize: 12, color: GRAY, marginTop: 1 },
  points: { fontFamily: "Anton", fontSize: 18, color: GOLD, width: 60, textAlign: "right" },

  empty: { padding: 32, alignItems: "center" },
  emptyText: { fontFamily: "Inter", fontSize: 14, color: GRAY, textAlign: "center", lineHeight: 22, maxWidth: 360 },

  loadMore: { paddingVertical: 14, alignItems: "center" },
  loadMoreText: { fontFamily: "InterSemiBold", fontSize: 13, color: GOLD, letterSpacing: 0.5 },

  stickyWrap: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: 0,
    borderTopWidth: 1,
    borderTopColor: BORDER,
    backgroundColor: "rgba(14,10,22,0.96)",
  },
  stickyInner: { paddingTop: 8, paddingBottom: 8 },
});
