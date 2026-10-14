import { useEffect, useReducer, useState } from "react";
// eslint-disable-next-line no-restricted-imports -- mirrors the web Fixtures screen, which styles RN primitives directly.
import { Image, Keyboard, Pressable as RNPressable, ScrollView, Text, TextInput, useWindowDimensions, View } from "react-native";
import { Pressable } from "react-native-gesture-handler";
import { StyleSheet } from "react-native-unistyles";
import { IconChevronLeft, IconChevronRight, IconLock } from "@tabler/icons-react-native";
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
import { EmptyFixtures } from "@/components/fixtures/FixtureSkeleton";
import { getWeekdayTitle } from "@/components/fixtures/getWeekdayTitle";
import { RefreshControl } from "@/components/RefreshControl";
import { showToast } from "@/components/Toast";
import { FixturesRound, FixturesStats } from "@/types/Fixtures";
import { useSubscribe } from "@/services/subscription/useSubscribe";
import { track } from "@/tracking";
import { didRoundEnd } from "@/utils/didRoundEnd";
import { didRoundStart } from "@/utils/didRoundStart";
import { useConfig } from "@/utils/useConfig";
import { useIsMember } from "@/utils/useUserProfile";
import { useReviewNudging } from "@/utils/useReviewNudging";
import { useSelectSeason } from "@/utils/useSelectSeason";
import { wait } from "@/utils/wait";
import { log } from "@/logging";

/**
 * Native twin of `fixtures/index.web.tsx` — the guessing game.
 *
 * The layout, wording and every measurement come from the web screen: the
 * breadcrumb, the header with the partner logo and round arrows, the four stat
 * cards, the deadline card, the matchday blocks and the submit button. The round
 * navigation is the web file's own reducer rather than `useSelectRound`, whose
 * built-in arrow row does not match the site.
 *
 * Everything the app does that the site cannot keeps working, and none of it is
 * visible until it fires:
 *
 *   • Pull-to-refresh, refetching rounds, fixtures, config and stats together.
 *   • A success/error toast and the App Store review prompt after a submission
 *     (the site shows an inline "Bud indberettet" line instead, because a web
 *     page has neither).
 *   • The skeleton while a round loads, instead of the site's blank box.
 *   • The season picker. The site always reads the active season; the app can
 *     look back at previous ones, and that picker used to hang off a navigation
 *     header this section no longer has — so it now sits beside the round
 *     arrows, which is the only reason this header differs from the site's.
 *   • The zero-height numeric input, which keeps the number pad warm for the
 *     score fields, and the tap-anywhere-to-dismiss layer behind the matchdays.
 */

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

// Deadline / lock card — hidden for members and once the round is live or ended.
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

const StatCard = ({ label, value, delta, preferLower }: { label: string; value: number | string; delta?: number; preferLower?: boolean }) => {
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

export default function Fixtures() {
  const userId = useUserProfileId();
  const { width } = useWindowDimensions();
  const isDesktop = width >= 900;
  const reviewNudging = useReviewNudging();

  const { shouldDisplayFixtures, shouldDisplayFixturesStatOverview, isLoading: configLoading, refetch: refetchConfig, ...config } = useConfig();

  /* Still called, but only for `pickedSeasonId`. The picker's button and modal
     were removed to match the site, which has no season control — and the hook
     seeds `selectedSeasonId` itself on mount, so dropping the call entirely
     would change which season this screen loads. Keeping it keeps that identical. */
  const { seasonId: pickedSeasonId } = useSelectSeason({ shouldSetHeaderRightButton: false });
  const { data: seasons } = useFixturesSeasons();
  const seasonId = pickedSeasonId ?? seasons?.find((s) => s.active)?.id ?? seasons?.[0]?.id;
  const { data: season } = useFixturesSeason(seasonId);
  const { data: rounds, refetch: refetchRounds } = useFixturesRounds(seasonId);

  // Round navigation — index 0 is the newest/live round; higher indices are older.
  const [roundIndex, dispatch] = useReducer((index: number, action: "prev" | "next" | "reset") => {
    if (!rounds) return index;
    if (action === "reset") return 0;
    if (action === "next" && index > 0) return index - 1;
    if (action === "prev" && index < rounds.length - 1) return index + 1;
    return index;
  }, 0);
  useEffect(() => dispatch("reset"), [seasonId]);

  const round = rounds?.[roundIndex] ?? null;
  const canGoNewer = roundIndex > 0;
  const canGoOlder = roundIndex < (rounds?.length ?? 0) - 1;

  const {
    data: matchdays = [],
    isLoading: matchdaysLoading,
    refetch: refetchFixtures,
  } = useFixturesMatchdays({ roundNumber: round?.number, seasonId, userId });
  const { data: submissions } = useFixturesSubmissions({ userId, roundNumber: round?.number, seasonId });
  const { mutateAsync: updateSubmissions } = useUpdateFixturesSubmissions();
  const { data: allStats, refetch: refetchStats } = useFixturesStats({ userId, seasonId });

  /* Per-round: the exact row for the round being shown (no cross-round fallback),
     so an unplayed round reads 0 / — for its round point + placering. The two
     total cards instead read the running standing as of the round. */
  const roundStat =
    round && allStats ? (allStats.find((s) => s.round_number === round.number && s.season_id === round.season_id) ?? null) : null;
  const totalStat = round ? latestStatUpTo(round.number, round.season_id, allStats) : null;
  const prevTotalStat = round ? latestStatUpTo(round.number - 1, round.season_id, allStats) : null;
  const isLiveRound = roundIndex === 0;

  /* Hold the skeleton back for a second so a warm cache never flashes it. */
  const [shouldDisplayLoading, setShouldDisplayLoading] = useState(false);
  useEffect(() => {
    const id = setTimeout(() => setShouldDisplayLoading(true), 1000);
    return () => clearTimeout(id);
  }, []);

  const handleRefresh = () => {
    refetchRounds();
    refetchFixtures();
    refetchConfig();
    refetchStats();
  };

  const handleSubmit = async () => {
    if (!round) return;
    try {
      if (!submissions) throw new Error("Mangler fixtures data");

      await updateSubmissions(submissions);
      track("FIXTURES_SUBMIT_ATTEMPT", { success: true, round });

      showToast({ text: "Dit bud er blevet indberettet", status: "success" });
      await wait(500);
      reviewNudging();
    } catch (error) {
      track("FIXTURES_SUBMIT_ATTEMPT", { success: false, round });
      showToast({ text: "Der opstod en fejl ved indberetning af dit bud. Prøv igen.", status: "error" });
      log(error);
    }
  };

  if (!configLoading && !shouldDisplayFixtures) {
    return (
      <ScrollView
        style={styles.page}
        contentContainerStyle={styles.pageContent}
        refreshControl={<RefreshControl refreshing={config.isRefetching} onRefresh={refetchConfig} progressViewOffset={0} />}
      >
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
    <>
      <ScrollView
        style={styles.page}
        contentContainerStyle={styles.pageContent}
        keyboardShouldPersistTaps="always"
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={false} onRefresh={handleRefresh} progressViewOffset={0} />}
      >
        {/* Zero-height numeric field: keeps the number pad warm for the score
            inputs, so the first tap on a fixture opens it without a beat. */}
        <TextInput style={styles.warmup} inputMode="numeric" />

        <View style={[styles.inner, isDesktop && styles.innerDesktop]}>
          {/* Tap anywhere off a score field to close the number pad.
              THIS MUST STAY THE FIRST CHILD OF `inner`. `absoluteFillObject`
              fills the nearest laid-out ancestor, which is `inner` — the whole
              page, not the matchday list it was written for. React Native paints
              later siblings on top, so while this sat just above the matchdays it
              covered everything declared before it: the breadcrumb, the header
              and, fatally, the round arrows. The matchdays came after it and
              stayed tappable, which is why scores and `Afgiv bud` always worked
              while ◀ ▶ did nothing — on iOS and Android alike. The web twin has no
              such overlay, so the same arrows worked on plshowet.dk.
              First child means every real control paints above it, and taps on
              empty space still reach it, so the keyboard still dismisses. */}
          {matchdays.length > 0 && !matchdaysLoading && <RNPressable style={StyleSheet.absoluteFillObject} onPress={() => Keyboard.dismiss()} />}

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
              {/* RNPressable (React Native's own), NOT the `Pressable` from
                  react-native-gesture-handler these two used to be. RNGH's
                  pressable never fired here on device — the submit button and
                  the keyboard-dismiss overlay further down this same ScrollView
                  are RNPressable and have always worked, which is what narrowed
                  it to the component rather than the handler or the layout. The
                  web twin keeps the RNGH import because the web build resolves
                  it to a DOM shim that works regardless; that is why the arrows
                  worked on plshowet.dk and were dead in the app.

                  The season picker that sat after these (a divider plus a
                  calendar button opening SelectSeasonModal) is gone: the site
                  has no such control, and the app is meant to mirror it. The
                  hook is still called for `pickedSeasonId` so the screen keeps
                  resolving exactly the same season it did before — only the way
                  in has been taken away. */}
              <View style={styles.roundNav}>
                <RNPressable
                  style={[styles.roundBtn, !canGoOlder && styles.roundBtnDisabled]}
                  disabled={!canGoOlder}
                  onPress={() => dispatch("prev")}
                  hitSlop={8}
                  accessibilityRole="button"
                  accessibilityLabel="Forrige runde"
                >
                  <IconChevronLeft size={18} color={canGoOlder ? CLOUD : "rgba(250,249,251,0.3)"} />
                </RNPressable>
                <View style={styles.roundLabelWrap}>
                  <Text style={styles.roundLabel}>
                    {roundPrefix}Runde {round?.number ?? "—"}
                  </Text>
                </View>
                <RNPressable
                  style={[styles.roundBtn, !canGoNewer && styles.roundBtnDisabled]}
                  disabled={!canGoNewer}
                  onPress={() => dispatch("next")}
                  hitSlop={8}
                  accessibilityRole="button"
                  accessibilityLabel="Næste runde"
                >
                  <IconChevronRight size={18} color={canGoNewer ? CLOUD : "rgba(250,249,251,0.3)"} />
                </RNPressable>
              </View>
            </View>
          </View>

          {/* The push-permission prompt used to sit here as a purple `Message`
              card. It moved to a single-line bar at the top of the home screen
              (`components/notifications/NotificationsPermissionBanner`): the
              card was in the old theme, it interrupted the middle of this page,
              and it reappeared every 14 or 28 days. The new bar is asked once
              and answered once. */}

          {/* Stat cards */}
          {showStats && (
            <View style={styles.statGrid}>
              <StatCard
                label="Point total"
                value={totalStat.total_points}
                delta={totalStat.total_points - (prevTotalStat?.total_points ?? totalStat.total_points)}
              />
              <StatCard
                label="Placering"
                value={`#${totalStat.overall_rank}`}
                delta={totalStat.overall_rank - (prevTotalStat?.overall_rank ?? totalStat.overall_rank)}
                preferLower
              />
              <StatCard label="Rundepoint" value={roundStat?.points ?? 0} />
              <StatCard label="Rundeplacering" value={roundStat?.rank ? `#${roundStat.rank}` : "—"} preferLower />
            </View>
          )}

          {/* Deadline / lock messaging */}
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
                  <View style={styles.matchdayHeader} pointerEvents="none">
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
                </View>
              )}
            </>
          ) : (
            <View style={styles.loadingWrap}>{shouldDisplayLoading && <EmptyFixtures shouldDisplayInfo={roundIndex !== 0} />}</View>
          )}
        </View>
      </ScrollView>
    </>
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
  warmup: {
    height: 0,
    opacity: 0,
  },
  inner: {
    paddingHorizontal: 20,
    paddingTop: 24,
  },
  innerDesktop: {
    paddingHorizontal: 40,
    paddingTop: 28,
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
  /* Phones: the header row wraps and this block drops onto its own line.
     `alignSelf` is the cross axis in a row — it was centring vertically, while
     `justifyContent: space-between` left the wrapped item against the leading
     edge. Claiming the full line is what actually centres it, at every width. */
  headerRightMobile: {
    width: "100%",
    alignItems: "center",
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
  roundBtn: {
    width: 38,
    height: 38,
    borderRadius: 9,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "rgba(255,255,255,0.04)",
  },
  roundBtnDisabled: {
    opacity: 0.5,
  },
  roundLabelWrap: {
    alignItems: "center",
    minWidth: 110,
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
  },
  submitText: {
    fontFamily: "InterSemiBold",
    fontSize: 14,
    letterSpacing: 0.5,
    color: DARK,
    textTransform: "uppercase",
  },

  loadingWrap: {
    minHeight: 240,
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
