import { useEffect, useMemo, useState } from "react";
// eslint-disable-next-line no-restricted-imports -- matches sibling web dashboard screens which use RN Text directly.
import { Pressable, ScrollView, Text, useWindowDimensions, View } from "react-native";
import { StyleSheet } from "react-native-unistyles";
import { IconCheck, IconChevronDown, IconChevronLeft, IconChevronRight } from "@tabler/icons-react-native";
import { router } from "expo-router";
import {
  useFixturesOverallLeaderboard,
  useFixturesRoundLeaderboard,
  useFixturesRounds,
  useFixturesSeasons,
  useFixturesStats,
} from "@/api/fixtures";
import { useUserProfile, useUserProfileId } from "@/api/profile";
import { Avatar } from "@/components/Avatar";
import { getClub } from "@/utils/getClub";
import { FixturesLeagueMember } from "@/types/Fixtures";
import { useExtractedLocalSearchParams } from "@/utils/useRouteId";
import { BORDER, CLOUD, DARK, GOLD, GRAY, PANEL, WELL, gold } from "@/components/fixtures/palette";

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
      style={[styles.row, user_id && styles.rowClickable, isSelf && styles.rowSelf, sticky && styles.rowSticky]}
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

export default function FixturesLeaderboardWeb() {
  const { type = "overall" } = useExtractedLocalSearchParams() as { type?: Board };
  const board: Board = type === "round" ? "round" : "overall";
  const { width } = useWindowDimensions();
  const isDesktop = width >= 900;

  const profileId = useUserProfileId();
  const { data: profile } = useUserProfile();
  const { data: seasons } = useFixturesSeasons();
  const [pickedSeasonId, setPickedSeasonId] = useState<string | undefined>();
  const [seasonOpen, setSeasonOpen] = useState(false);
  const seasonId = pickedSeasonId ?? seasons?.find((s) => s.active)?.id ?? seasons?.[0]?.id;
  const season = seasons?.find((s) => s.id === seasonId);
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
      <ScrollView contentContainerStyle={styles.pageContent} onScroll={undefined}>
        <View style={[styles.inner, isDesktop && styles.innerDesktop]}>
          <Text style={styles.breadcrumb}>PROFIL / FIXTURES / STILLINGEN</Text>
          <Text style={styles.h1}>Stillingen</Text>
          <Text style={styles.subtitle}>Se hvor du ligger — samlet for sæsonen eller for den aktuelle runde.</Text>

          <View style={styles.controlRow}>
            {/* Segmented toggle */}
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

            {/* Season picker, so finished seasons stay viewable (the app has one too) */}
            {(seasons?.length ?? 0) > 1 && (
              <View style={styles.seasonWrap}>
                <Pressable style={styles.seasonBtn} onPress={() => setSeasonOpen((o) => !o)} accessibilityRole="button" accessibilityLabel="Vælg sæson">
                  <Text style={styles.seasonBtnText}>{season?.name ?? "Vælg sæson"}</Text>
                  <IconChevronDown size={14} color={GRAY} />
                </Pressable>
                {seasonOpen && (
                  <>
                    <Pressable style={styles.menuBackdrop} onPress={() => setSeasonOpen(false)} />
                    <View style={styles.seasonMenu}>
                      {seasons?.map((s) => (
                        <Pressable
                          key={s.id}
                          style={styles.seasonItem}
                          onPress={() => {
                            setPickedSeasonId(s.id);
                            setSeasonOpen(false);
                          }}
                        >
                          <Text style={[styles.seasonItemText, s.id === seasonId && styles.seasonItemTextActive]}>{s.name}</Text>
                          {s.id === seasonId && <IconCheck size={15} color={CLOUD} />}
                        </Pressable>
                      ))}
                    </View>
                  </>
                )}
              </View>
            )}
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
              members.map((m, i) => (
                <Row key={`${board}-${m.user_id ?? i}`} item={m} isSelf={m.user_id === profile?.id} />
              ))
            )}

            {active.hasNextPage && (
              <Pressable style={styles.loadMore} onPress={() => active.fetchNextPage()} disabled={active.isFetching}>
                <Text style={styles.loadMoreText}>{active.isFetching ? "Henter…" : "Vis flere"}</Text>
              </Pressable>
            )}
          </View>
        </View>
      </ScrollView>

      {/* Sticky own row */}
      {selfRow && !selfInList && (
        <View style={[styles.stickyWrap, isDesktop && styles.stickyWrapDesktop]}>
          <View style={[styles.inner, isDesktop && styles.innerDesktop, styles.stickyInner]}>
            <Row item={selfRow} isSelf sticky />
          </View>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: DARK },
  pageContent: { flexGrow: 1, paddingBottom: 120 },
  inner: { paddingHorizontal: 20, paddingTop: 24 },
  innerDesktop: {
    _web: { maxWidth: 820, marginHorizontal: "auto" as any, width: "100%", paddingHorizontal: 40, paddingTop: 28 },
  },
  breadcrumb: { fontFamily: "InterSemiBold", fontSize: 11, letterSpacing: 1.5, color: GOLD, marginBottom: 10 },
  h1: { fontFamily: "Anton", fontSize: 32, color: CLOUD, marginBottom: 10 },
  subtitle: { fontFamily: "Inter", fontSize: 14, color: GRAY, lineHeight: 22, marginBottom: 22, maxWidth: 560 },

  /* Above the table below it, so the open season menu is not covered. */
  controlRow: { flexDirection: "row", flexWrap: "wrap", alignItems: "center", justifyContent: "space-between", gap: 12, marginBottom: 20, zIndex: 200 },
  seasonWrap: { position: "relative", zIndex: 200 },
  seasonBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    height: 42,
    paddingHorizontal: 14,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: BORDER,
    backgroundColor: PANEL,
    _web: { cursor: "pointer" as never },
  },
  seasonBtnText: { fontFamily: "InterSemiBold", fontSize: 13, color: CLOUD },
  menuBackdrop: { _web: { position: "fixed" as never }, top: 0, left: 0, right: 0, bottom: 0, zIndex: 40 },
  seasonMenu: {
    position: "absolute",
    top: 48,
    right: 0,
    minWidth: 180,
    backgroundColor: WELL,
    borderWidth: 1,
    borderColor: BORDER,
    borderRadius: 10,
    paddingVertical: 6,
    zIndex: 50,
    _web: { boxShadow: "0 12px 32px rgba(0,0,0,0.5)" as never },
  },
  seasonItem: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 12, paddingVertical: 10, paddingHorizontal: 14, _web: { cursor: "pointer" as never } },
  seasonItemText: { fontFamily: "Inter", fontSize: 14, color: "rgba(250,249,251,0.6)" },
  seasonItemTextActive: { fontFamily: "InterSemiBold", color: CLOUD },

  segment: {
    flexDirection: "row",
    backgroundColor: PANEL,
    borderWidth: 1,
    borderColor: BORDER,
    borderRadius: 12,
    padding: 4,
    alignSelf: "flex-start",
  },
  segmentBtn: { paddingVertical: 8, paddingHorizontal: 22, borderRadius: 9, _web: { cursor: "pointer" as any } },
  segmentBtnActive: { backgroundColor: GOLD },
  segmentText: { fontFamily: "InterSemiBold", fontSize: 13, color: GRAY, letterSpacing: 0.3 },
  segmentTextActive: { color: DARK },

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
  roundNavBtn: { width: 34, height: 34, borderRadius: 999, alignItems: "center", justifyContent: "center", _web: { cursor: "pointer" as any } },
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
  rowClickable: {
    _web: {
      cursor: "pointer" as any,
      transitionProperty: "background-color" as any,
      transitionDuration: "150ms" as any,
    },
  },
  rowSelf: { backgroundColor: gold(0.08) },
  rowSticky: { borderBottomWidth: 0 },
  rankCol: { width: 32, alignItems: "center" },
  rank: { fontFamily: "Anton", fontSize: 16, color: CLOUD },
  info: { flex: 1, minWidth: 0 },
  name: { fontFamily: "InterSemiBold", fontSize: 14, color: CLOUD },
  club: { fontFamily: "Inter", fontSize: 12, color: GRAY, marginTop: 1 },
  points: { fontFamily: "Anton", fontSize: 18, color: GOLD, width: 60, textAlign: "right" },

  empty: { padding: 32, alignItems: "center" },
  emptyText: { fontFamily: "Inter", fontSize: 14, color: GRAY, textAlign: "center", lineHeight: 22, maxWidth: 360 },

  loadMore: { paddingVertical: 14, alignItems: "center", _web: { cursor: "pointer" as any } },
  loadMoreText: { fontFamily: "InterSemiBold", fontSize: 13, color: GOLD, letterSpacing: 0.5 },

  stickyWrap: {
    _web: { position: "sticky" as any, bottom: 0 },
    borderTopWidth: 1,
    borderTopColor: BORDER,
    backgroundColor: "rgba(14,10,22,0.96)",
  },
  stickyWrapDesktop: {},
  stickyInner: { paddingTop: 8, paddingBottom: 8 },
});
