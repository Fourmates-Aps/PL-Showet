import { useEffect, useReducer, useState } from "react";
// eslint-disable-next-line no-restricted-imports -- matches sibling web dashboard screens (index.web.tsx) which use RN Text directly.
import { Image, Pressable as RNPressable, ScrollView, Text, useWindowDimensions, View } from "react-native";
import { Pressable } from "react-native-gesture-handler";
import { StyleSheet } from "react-native-unistyles";
import { IconChevronLeft, IconChevronRight } from "@tabler/icons-react-native";
import { IconLock } from "@tabler/icons-react-native";
import { Duration, formatDuration, intervalToDuration } from "date-fns";
import { da } from "date-fns/locale/da";
import {
  useFixturesMatchdays,
  useFixturesRounds,
  useFixturesSeason,
  useFixturesSeasons,
  useFixturesStats,
  useFixturesSubmissions,
  useHasStartedFixturesMatch,
  useHasSubmissionsForAllMatches,
  useUpdateFixturesSubmissions,
} from "@/api/fixtures";
import { useUserProfileId } from "@/api/profile";
import { Fixture } from "@/components/fixtures/Fixture";
import { getWeekdayTitle } from "@/components/fixtures/getWeekdayTitle";
import { FixturesRound, FixturesStats } from "@/types/Fixtures";
import { useSubscribe } from "@/services/subscription/useSubscribe";
import { track } from "@/tracking";
import { didRoundEnd } from "@/utils/didRoundEnd";
import { didRoundStart } from "@/utils/didRoundStart";
import { useConfig } from "@/utils/useConfig";
import { useIsMember } from "@/utils/useUserProfile";
import { wait } from "@/utils/wait";
import { log } from "@/logging";

const DARK = "#0E0A16";
const PANEL = "#1C1625";
const GOLD = "#F2C94C";
const GRAY = "#9CA3AF";
const CLOUD = "#FAF9FB";
const BORDER = "rgba(255,255,255,0.08)";
const GREEN = "#4ADE80";
const RED = "#F87171";

// The most recent stat row up to and including `roundNumber` — the running
// season standing *as of* that round. Used for the Point total / Placering
// cards so they never blank on a round nobody has played yet.
const latestStatUpTo = (roundNumber: number, seasonId?: string, stats?: FixturesStats[]): FixturesStats | null => {
  const rows = (stats ?? []).filter((s) => s.season_id === seasonId && s.round_number <= roundNumber);
  return rows.length ? rows.reduce((a, b) => (b.round_number > a.round_number ? b : a)) : null;
};

// Dark-themed deadline / lock card — mirrors the native Countdown component's
// logic (hidden for members and once the round is live/ended) but styled to the
// dashboard instead of the old purple Message.
const DeadlineCard = ({ round }: { round: FixturesRound }) => {
  const isMember = useIsMember();
  const subscribe = useSubscribe();
  const [now, setNow] = useState(Date.now());
  const { data: hasStartedMatch } = useHasStartedFixturesMatch({ roundNumber: round.number, seasonId: round.season_id });
  const { data: hasAllSubmissions } = useHasSubmissionsForAllMatches({ roundNumber: round.number, seasonId: round.season_id });

  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 60 * 1000);
    return () => clearInterval(id);
  }, []);

  if (didRoundEnd(round) || hasStartedMatch || isMember) return null;

  if (didRoundStart(round)) {
    // Round has kicked off; non-members can unlock per-match guessing.
    return (
      <Pressable
        style={[styles.deadlineCard, styles.deadlineLocked]}
        onPress={() => {
          track("FIXTURES_ROUND_STARTED_SUBSCRIPTION_ATTEMPT", { round });
          subscribe({ source: "fixtures" });
        }}
      >
        <View style={styles.deadlineIcon}>
          <IconLock size={16} color={GOLD} />
        </View>
        <View style={styles.deadlineTextWrap}>
          <Text style={styles.deadlineTitle}>Runden er lukket for bud</Text>
          <Text style={styles.deadlineSub}>Som medlem kan du gætte helt indtil kampstart — lås op her.</Text>
        </View>
        <View style={styles.deadlineCta}>
          <Text style={styles.deadlineCtaText}>Lås op</Text>
        </View>
      </Pressable>
    );
  }

  const duration = intervalToDuration({ start: new Date(now), end: new Date(round.starts_at) });
  const daysLeft = duration.days ?? 0;
  const format: (keyof Duration)[] = daysLeft > 5 ? ["days"] : ["days", "hours", "minutes"];
  const timeLeft = formatDuration(duration, { delimiter: ", ", format, locale: da });
  const urgent = !hasAllSubmissions && daysLeft < 3;

  return (
    <View style={[styles.deadlineCard, urgent && styles.deadlineUrgent]}>
      <View style={[styles.deadlineDot, { backgroundColor: urgent ? RED : GOLD }]} />
      <Text style={styles.deadlineLabel}>Deadline</Text>
      <Text style={[styles.deadlineValue, urgent && { color: RED }]}>{timeLeft}</Text>
    </View>
  );
};

const StatCard = ({
  label,
  value,
  delta,
  preferLower,
}: {
  label: string;
  value: number | string;
  delta?: number;
  preferLower?: boolean;
}) => {
  const improved = delta !== undefined && delta !== 0 ? (preferLower ? delta < 0 : delta > 0) : undefined;
  return (
    <View style={styles.statCard}>
      <Text style={styles.statLabel}>{label}</Text>
      <View style={styles.statValueRow}>
        <Text style={styles.statValue}>{value}</Text>
        {improved !== undefined && (
          <Text style={[styles.statDelta, { color: improved ? GREEN : RED }]}>
            {improved ? "▲" : "▼"} {Math.abs(delta ?? 0)}
          </Text>
        )}
      </View>
    </View>
  );
};

export default function FixturesGameWeb() {
  const userId = useUserProfileId();
  const { width } = useWindowDimensions();
  const isDesktop = width >= 900;

  const { shouldDisplayFixtures, shouldDisplayFixturesStatOverview, isLoading: configLoading } = useConfig();

  const { data: seasons } = useFixturesSeasons();
  const seasonId = seasons?.find((s) => s.active)?.id ?? seasons?.[0]?.id;
  const { data: season } = useFixturesSeason(seasonId);
  const { data: rounds } = useFixturesRounds(seasonId);

  // Round navigation — index 0 is the newest/live round; higher indices are older.
  const [roundIndex, dispatch] = useReducer(
    (index: number, action: "prev" | "next" | "reset") => {
      if (!rounds) return index;
      if (action === "reset") return 0;
      if (action === "next" && index > 0) return index - 1;
      if (action === "prev" && index < rounds.length - 1) return index + 1;
      return index;
    },
    0,
  );
  useEffect(() => dispatch("reset"), [seasonId]);

  const round = rounds?.[roundIndex] ?? null;
  const canGoNewer = roundIndex > 0;
  const canGoOlder = roundIndex < (rounds?.length ?? 0) - 1;

  const { data: matchdays = [], isLoading: matchdaysLoading } = useFixturesMatchdays({
    roundNumber: round?.number,
    seasonId,
    userId,
  });
  const { data: submissions } = useFixturesSubmissions({ userId, roundNumber: round?.number, seasonId });
  const { mutateAsync: updateSubmissions } = useUpdateFixturesSubmissions();
  const { data: allStats } = useFixturesStats({ userId, seasonId });

  /* Per-round: the exact row for the round being shown (no cross-round fallback),
     so an unplayed round reads 0 / — for its round point + placering. The two
     total cards instead read the running standing as of the round. */
  const roundStat = round && allStats ? allStats.find((s) => s.round_number === round.number && s.season_id === round.season_id) ?? null : null;
  const totalStat = round ? latestStatUpTo(round.number, round.season_id, allStats) : null;
  const prevTotalStat = round ? latestStatUpTo(round.number - 1, round.season_id, allStats) : null;
  const isLiveRound = roundIndex === 0;

  const [confirmVisible, setConfirmVisible] = useState(false);

  const handleSubmit = async () => {
    if (!round || !submissions) return;
    try {
      await updateSubmissions(submissions);
      track("FIXTURES_SUBMIT_ATTEMPT", { success: true, round });
      setConfirmVisible(true);
      await wait(3000);
      setConfirmVisible(false);
    } catch (error) {
      track("FIXTURES_SUBMIT_ATTEMPT", { success: false, round });
      log(error);
    }
  };

  if (!configLoading && !shouldDisplayFixtures) {
    return (
      <ScrollView style={styles.page} contentContainerStyle={styles.pageContent}>
        <View style={[styles.inner, isDesktop && styles.innerDesktop]}>
          <Text style={styles.h1}>Fixtures</Text>
          <View style={styles.notice}>
            <Text style={styles.noticeText}>Fixtures er netop i gang med at blive opdateret. Vi vender snart tilbage!</Text>
          </View>
        </View>
      </ScrollView>
    );
  }

  const showStats = shouldDisplayFixturesStatOverview && totalStat && totalStat.total_points && totalStat.overall_rank;
  const roundPrefix = season && !season.active ? `${season.name} · ` : "";

  return (
    <ScrollView style={styles.page} contentContainerStyle={styles.pageContent}>
      <View style={[styles.inner, isDesktop && styles.innerDesktop]}>
        {/* Header */}
        <Text style={styles.breadcrumb}>PROFIL / FIXTURES</Text>
        <View style={styles.headerRow}>
          <View style={styles.headerText}>
            <Text style={styles.h1}>Fixtures</Text>
            <Text style={styles.subtitle}>
              Gæt resultaterne, dyst mod dine venner og andre PL-fans & vind både håneretten & lækre præmier!
            </Text>
          </View>

          {/* Power Fixtures partner logo, with the round selector below it. */}
          <View style={[styles.headerRight, !isDesktop && styles.headerRightMobile]}>
            <Image
              source={{ uri: "https://plshowet.dk/images/powerFixturesLogo.png" }}
              style={styles.partnerLogo}
              resizeMode="contain"
              accessibilityLabel="Power Fixtures"
            />
            <View style={[styles.roundNav, !isDesktop && styles.roundNavCentered]}>
              <Pressable
                style={[styles.roundBtn, !canGoOlder && styles.roundBtnDisabled]}
                disabled={!canGoOlder}
                onPress={() => dispatch("prev")}
              >
                <IconChevronLeft size={18} color={canGoOlder ? CLOUD : "rgba(250,249,251,0.3)"} />
              </Pressable>
              <View style={styles.roundLabelWrap}>
                <Text style={styles.roundLabel}>
                  {roundPrefix}Runde {round?.number ?? "—"}
                </Text>
              </View>
              <Pressable
                style={[styles.roundBtn, !canGoNewer && styles.roundBtnDisabled]}
                disabled={!canGoNewer}
                onPress={() => dispatch("next")}
              >
                <IconChevronRight size={18} color={canGoNewer ? CLOUD : "rgba(250,249,251,0.3)"} />
              </Pressable>
            </View>
          </View>
        </View>

        {/* Stat cards */}
        {showStats && (
          <View style={styles.statGrid}>
            <StatCard label="Point total" value={totalStat.total_points} delta={totalStat.total_points - (prevTotalStat?.total_points ?? totalStat.total_points)} />
            <StatCard label="Placering" value={`#${totalStat.overall_rank}`} delta={totalStat.overall_rank - (prevTotalStat?.overall_rank ?? totalStat.overall_rank)} preferLower />
            <StatCard label="Rundepoint" value={roundStat?.points ?? 0} />
            <StatCard label="Rundeplacering" value={roundStat?.rank ? `#${roundStat.rank}` : "—"} preferLower />
          </View>
        )}

        {/* Deadline / lock messaging (reused game logic) */}
        {round && isLiveRound && (
          <View style={styles.countdownWrap}>
            <DeadlineCard round={round} />
          </View>
        )}

        {/* Matchdays */}
        {matchdays.length > 0 && !matchdaysLoading ? (
          <>
            {matchdays.map(([slot, dayFixtures]) => (
              <View key={slot} style={styles.matchdayBlock}>
                <View style={styles.matchdayHeader}>
                  <View style={styles.matchdayLine} />
                  <Text style={styles.matchdayTitle}>{getWeekdayTitle(new Date(slot), dayFixtures.length)}</Text>
                  <View style={styles.matchdayLine} />
                </View>
                <View style={[styles.matchList, isDesktop && styles.matchListDesktop]}>
                  {Array.isArray(dayFixtures) &&
                    dayFixtures.map((fixture) => (
                      <View key={fixture.id} style={styles.matchRow}>
                        <Fixture match={fixture} userId={userId} />
                      </View>
                    ))}
                </View>
              </View>
            ))}

            {isLiveRound && (
              <View style={styles.submitWrap}>
                <RNPressable style={styles.submitBtn} onPress={handleSubmit}>
                  <Text style={styles.submitText}>Afgiv bud</Text>
                </RNPressable>
                {confirmVisible && <Text style={styles.confirmText}>Bud indberettet ✓</Text>}
              </View>
            )}
          </>
        ) : (
          <View style={styles.loadingWrap} />
        )}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  page: {
    flex: 1,
    backgroundColor: DARK,
  },
  pageContent: {
    flexGrow: 1,
    paddingBottom: 130,
  },
  inner: {
    paddingHorizontal: 20,
    paddingTop: 24,
  },
  innerDesktop: {
    _web: {
      maxWidth: 1080,
      marginHorizontal: "auto" as any,
      width: "100%",
      paddingHorizontal: 40,
      paddingTop: 28,
    },
  },
  breadcrumb: {
    fontFamily: "InterSemiBold",
    fontSize: 11,
    letterSpacing: 1.5,
    color: GOLD,
    marginBottom: 10,
  },
  headerRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    justifyContent: "space-between",
    flexWrap: "wrap",
    gap: 16,
    marginBottom: 16,
  },
  headerText: {
    minWidth: 240,
    flexShrink: 1,
  },
  h1: {
    fontFamily: "Anton",
    fontSize: 32,
    color: CLOUD,
    marginBottom: 8,
  },
  subtitle: {
    fontFamily: "Inter",
    fontSize: 14,
    color: GRAY,
    lineHeight: 22,
    maxWidth: 460,
  },

  // ── Header right (partner logo stacked above the round selector) ──
  headerRight: {
    alignItems: "flex-end",
    gap: 12,
  },
  headerRightMobile: {
    alignItems: "center",
    _web: { marginLeft: "auto" as any, marginRight: "auto" as any },
  },
  partnerLogo: {
    width: 190,
    maxWidth: "100%",
    aspectRatio: 470 / 200,
  },

  // ── Round selector ───────────────────────────────────────
  roundNav: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: PANEL,
    borderWidth: 1,
    borderColor: BORDER,
    borderRadius: 12,
    padding: 6,
  },
  roundNavCentered: {
    _web: { marginLeft: "auto" as any, marginRight: "auto" as any },
  },
  roundBtn: {
    width: 38,
    height: 38,
    borderRadius: 9,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "rgba(255,255,255,0.04)",
    _web: { cursor: "pointer" as any },
  },
  roundBtnDisabled: {
    _web: { cursor: "default" as any },
    opacity: 0.5,
  },
  roundLabelWrap: {
    alignItems: "center",
    minWidth: 120,
    paddingHorizontal: 8,
  },
  roundLabel: {
    fontFamily: "InterSemiBold",
    fontSize: 14,
    color: CLOUD,
  },

  // ── Stat cards ───────────────────────────────────────────
  statGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 12,
    marginBottom: 28,
  },
  statCard: {
    flexGrow: 1,
    flexBasis: 150,
    minWidth: 140,
    backgroundColor: PANEL,
    borderWidth: 1,
    borderColor: BORDER,
    borderRadius: 14,
    paddingVertical: 16,
    paddingHorizontal: 18,
  },
  statLabel: {
    fontFamily: "InterSemiBold",
    fontSize: 10,
    letterSpacing: 1,
    color: GRAY,
    textTransform: "uppercase",
    marginBottom: 8,
  },
  statValueRow: {
    flexDirection: "row",
    alignItems: "baseline",
    gap: 8,
  },
  statValue: {
    fontFamily: "Anton",
    fontSize: 26,
    color: GOLD,
  },
  statDelta: {
    fontFamily: "InterSemiBold",
    fontSize: 12,
  },

  countdownWrap: {
    marginBottom: 20,
  },
  deadlineCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    backgroundColor: PANEL,
    borderWidth: 1,
    borderColor: BORDER,
    borderRadius: 14,
    paddingVertical: 16,
    paddingHorizontal: 20,
  },
  deadlineUrgent: {
    borderColor: "rgba(248,113,113,0.4)",
    backgroundColor: "rgba(248,113,113,0.08)",
  },
  deadlineLocked: {
    borderColor: "rgba(242,201,76,0.35)",
    _web: { cursor: "pointer" as any },
  },
  deadlineDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  deadlineLabel: {
    fontFamily: "InterSemiBold",
    fontSize: 11,
    letterSpacing: 1.5,
    color: GRAY,
    textTransform: "uppercase",
  },
  deadlineValue: {
    fontFamily: "InterSemiBold",
    fontSize: 14,
    color: CLOUD,
    flex: 1,
  },
  deadlineIcon: {
    width: 34,
    height: 34,
    borderRadius: 9,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "rgba(242,201,76,0.12)",
  },
  deadlineTextWrap: {
    flex: 1,
  },
  deadlineTitle: {
    fontFamily: "InterSemiBold",
    fontSize: 14,
    color: CLOUD,
  },
  deadlineSub: {
    fontFamily: "Inter",
    fontSize: 12.5,
    color: GRAY,
    marginTop: 2,
  },
  deadlineCta: {
    backgroundColor: GOLD,
    borderRadius: 9,
    paddingVertical: 9,
    paddingHorizontal: 16,
  },
  deadlineCtaText: {
    fontFamily: "InterSemiBold",
    fontSize: 12,
    letterSpacing: 0.5,
    color: DARK,
    textTransform: "uppercase",
  },

  // ── Matchdays ────────────────────────────────────────────
  matchdayBlock: {
    marginBottom: 8,
  },
  matchdayHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
    marginTop: 18,
    marginBottom: 16,
  },
  matchdayLine: {
    flex: 1,
    height: 1,
    backgroundColor: BORDER,
  },
  matchdayTitle: {
    fontFamily: "InterSemiBold",
    fontSize: 11,
    letterSpacing: 1.5,
    color: GRAY,
    textTransform: "uppercase",
  },
  matchList: {
    gap: 10,
  },
  matchListDesktop: {
    // One vertical list on desktop too (not a multi-column grid).
    gap: 12,
  },
  matchRow: {
    backgroundColor: PANEL,
    borderWidth: 1,
    borderColor: BORDER,
    borderRadius: 14,
    overflow: "hidden",
    padding: 8,
  },

  // ── Submit (inline save button at the end of the round) ──
  submitWrap: {
    alignItems: "center",
    marginTop: 28,
    gap: 10,
  },
  submitBtn: {
    backgroundColor: GOLD,
    borderRadius: 12,
    paddingVertical: 16,
    paddingHorizontal: 56,
    alignItems: "center",
    _web: { cursor: "pointer" as any, boxShadow: "0 10px 30px rgba(242,201,76,0.25)" as any },
  },
  submitText: {
    fontFamily: "InterSemiBold",
    fontSize: 14,
    letterSpacing: 0.5,
    color: DARK,
    textTransform: "uppercase",
  },
  confirmText: {
    fontFamily: "InterSemiBold",
    fontSize: 13,
    color: GREEN,
  },

  loadingWrap: {
    height: 240,
  },
  notice: {
    backgroundColor: PANEL,
    borderWidth: 1,
    borderColor: BORDER,
    borderRadius: 14,
    padding: 24,
    marginTop: 12,
  },
  noticeText: {
    fontFamily: "Inter",
    fontSize: 14,
    color: GRAY,
    lineHeight: 22,
  },
});
