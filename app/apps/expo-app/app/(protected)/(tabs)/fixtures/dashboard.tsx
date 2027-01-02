import { useEffect, useMemo, useState } from "react";
// eslint-disable-next-line no-restricted-imports -- web fixtures screens use RN primitives directly.
import { Pressable, Text, View, useWindowDimensions } from "react-native";
import { StyleSheet } from "react-native-unistyles";
import { IconArrowDown, IconArrowUp, IconChevronDown, IconChevronLeft, IconChevronRight, IconTargetArrow } from "@tabler/icons-react-native";
import { useFixturesActiveSeasonId, useFixturesDashboard, useFixturesLifetimeStats, useFixturesRounds, useFixturesSeasons, useFixturesStats } from "@/api/fixtures";
import { useUserProfile, useUserProfileId } from "@/api/profile";
import { useRoundNumber } from "@/utils/useRoundNumber";
import { Avatar } from "@/components/Avatar";
import { ClubBox } from "@/components/ClubBox";
import { getClub } from "@/utils/getClub";
import { FixturesStats } from "@/types/Fixtures";
import { BORDER, CLOUD, DARK, GOLD, GRAY, PANEL } from "@/components/fixtures/palette";

const UP = "#4ADE80";
const DOWN = "#F87171";

type View_ = "overall" | "round";

/**
 * One figure with its label, and optionally an arrow showing which way it moved
 * since the previous round.
 *
 * `preferLower` exists because the two headline stats disagree about what "good"
 * means: gaining points is an improvement, but so is your position going DOWN in
 * number. Without it, climbing the table would draw a red arrow.
 */
const Stat = ({
  value,
  label,
  delta,
  preferLower,
  icon,
  wide,
}: {
  value: string;
  label: string;
  delta?: number | null;
  preferLower?: boolean;
  icon?: React.ReactNode;
  wide?: boolean;
}) => {
  const improved = delta == null || delta === 0 ? null : preferLower ? delta < 0 : delta > 0;

  /* Phone-sized figures. At 34/46px a value like "43.18%" overflows its tile and
     `numberOfLines={1}` clips it to "43.1…"; the narrower sizes let the real
     number show, and the row reads less shouty on a small screen. Same
     breakpoint the hero above uses. */
  const { width } = useWindowDimensions();
  const isPhone = width < 620;

  return (
    <View style={[styles.stat, wide && styles.statWide]}>
      <View style={styles.statValueRow}>
        {icon}
        <Text
          style={[styles.statValue, wide && styles.statValueWide, isPhone && (wide ? styles.statValueWidePhone : styles.statValuePhone)]}
          numberOfLines={1}
        >
          {value}
        </Text>
        {improved !== null &&
          (improved ? (
            <IconArrowUp size={wide ? 26 : 20} color={UP} strokeWidth={3} />
          ) : (
            <IconArrowDown size={wide ? 26 : 20} color={DOWN} strokeWidth={3} />
          ))}
      </View>
      <Text style={styles.statLabel}>{label}</Text>
    </View>
  );
};

export default function FixturesDashboard() {
  const userId = useUserProfileId();
  const { data: profile } = useUserProfile();
  const { data: activeSeasonId } = useFixturesActiveSeasonId();
  const { data: seasons } = useFixturesSeasons();
  const { data: liveRound } = useRoundNumber();
  const { width } = useWindowDimensions();
  const isPhone = width < 620;

  const [view, setView] = useState<View_>("overall");
  const [pickedSeasonId, setPickedSeasonId] = useState<string | undefined>();
  const [seasonOpen, setSeasonOpen] = useState(false);
  const seasonId = pickedSeasonId ?? activeSeasonId;
  const season = seasons?.find((s) => s.id === seasonId);
  /* The live round belongs to the active season. Applied to a finished one it
     would show that season after the same round number, not its final result. */
  const roundNumber = seasonId === activeSeasonId ? liveRound : undefined;

  const { data: stats } = useFixturesStats({ userId, seasonId });
  const { data: lifetime } = useFixturesLifetimeStats(userId);
  const { data: dashboard } = useFixturesDashboard(seasonId);
  const { data: rounds } = useFixturesRounds(seasonId);

  /* Which round the RUNDE view shows. The < > arrows step through the season's
     rounds; it defaults to the live/most-recent round. The SAMLET view ignores
     it and always reads the latest cumulative total. */
  const roundNums = useMemo(() => Array.from(new Set((rounds ?? []).map((r) => r.number))).sort((a, b) => a - b), [rounds]);
  const [pickedRound, setPickedRound] = useState<number | undefined>();
  useEffect(() => setPickedRound(undefined), [seasonId]);
  const latestRound = roundNums[roundNums.length - 1];
  const shownRound = view === "round" ? (pickedRound ?? roundNumber ?? latestRound) : roundNumber;
  const shownIdx = shownRound == null ? -1 : roundNums.indexOf(shownRound);
  const canOlderRound = shownIdx > 0;
  const canNewerRound = shownIdx >= 0 && shownIdx < roundNums.length - 1;

  /* fixtures_stats holds one row per round, newest first (round_number DESC).
     `previous` is the round immediately BEFORE `current`, which in a newest-first
     list is the NEXT index up, not the one below — getting that wrong compares
     against a later round and flips every arrow.

     RUNDE reads the picked round EXACTLY: a round nobody has played yet has no
     row, so it must read empty ("—"), never fall back to another round — that
     fallback is what made a switched round keep the previous round's numbers.
     SAMLET keeps the fallback to the latest row so the running total never
     blanks on an unplayed live round. */
  const { current, previous } = useMemo(() => {
    const rows: FixturesStats[] = stats ?? [];
    const index = rows.findIndex((s) => s.round_number === shownRound);
    if (view === "round") {
      return { current: index >= 0 ? rows[index] : null, previous: index >= 0 ? (rows[index + 1] ?? null) : null };
    }
    const at = index >= 0 ? index : 0;
    return { current: rows[at] ?? null, previous: rows[at + 1] ?? null };
  }, [stats, shownRound, view]);

  const num = (v: number | null | undefined) => (v == null ? null : v);
  const show = (v: number | null | undefined, prefix = "") => (v == null ? "—" : `${prefix}${v}`);

  /* On the opening round there is no earlier row to compare against, so the
     arrows would never appear. The native StatsOverview solves this with a
     baseline — an unranked start and a zero-ish points floor — so the very
     first round still shows movement. Mirroring it keeps web and app identical:
     climbing onto the board reads as position ↑, and no points yet reads as ↓. */
  const RANK_BASELINE = 99999;
  const POINTS_BASELINE = 1;
  const prevRank = (now: number | null, prev: number | null | undefined) =>
    prev != null ? prev : now != null ? RANK_BASELINE : null;
  const prevPoints = (now: number | null, prev: number | null | undefined) =>
    prev != null ? prev : now != null ? POINTS_BASELINE : null;

  /* The toggle swaps which pair of numbers the two headline tiles read from:
     season-to-date, or just the round that is showing. */
  const headline =
    view === "overall"
      ? {
          rank: num(current?.overall_rank),
          rankPrev: prevRank(num(current?.overall_rank), num(previous?.overall_rank)),
          points: num(current?.total_points),
          pointsPrev: prevPoints(num(current?.total_points), num(previous?.total_points)),
          rankLabel: "PLACERING SAMLET",
          pointsLabel: "POINT SAMLET",
        }
      : {
          rank: num(current?.rank),
          rankPrev: prevRank(num(current?.rank), num(previous?.rank)),
          points: num(current?.points),
          pointsPrev: prevPoints(num(current?.points), num(previous?.points)),
          rankLabel: "PLACERING RUNDE",
          pointsLabel: "POINT RUNDE",
        };

  const delta = (now: number | null, before: number | null) => (now == null || before == null ? null : now - before);

  const pletskud = lifetime?.correct_results ?? null;
  const outcomePct =
    lifetime?.submissions && lifetime.correct_outcomes != null
      ? `${Math.round((lifetime.correct_outcomes / lifetime.submissions) * 1000) / 10}%`
      : "—";

  /* Points per round across the season showing, not lifetime — it is the number
     that says whether you are playing well *now*. Reads the latest cumulative
     total (stats are newest-first) over the rounds that have been scored, so the
     figure is a season stat and does not shift when the round picker moves. */
  const perRound = useMemo(() => {
    const rows = stats ?? [];
    const played = rows.filter((s) => s.points != null);
    const latestTotal = rows[0]?.total_points;
    if (!played.length || latestTotal == null) return "—";
    return `${Math.round((latestTotal / played.length) * 10) / 10}`;
  }, [stats]);

  const fanClubName = dashboard?.fanOf ? getClub(dashboard.fanOf).name : null;

  return (
    <View style={styles.page}>
      <Text style={styles.eyebrow}>DASHBOARD</Text>

      {/* ── Who ─────────────────────────────────────── */}
      <View style={[styles.hero, isPhone && styles.heroPhone]}>
        <Avatar profile={profile ?? null} size="xxl" shouldDisplayMembersIcon={false} />
        <View style={[styles.heroText, isPhone && styles.heroTextPhone]}>
          <Text style={[styles.name, isPhone && styles.namePhone]} numberOfLines={1}>
            {profile?.public_name ?? "—"}
          </Text>
          <View style={[styles.heroMeta, isPhone && styles.heroMetaPhone]}>
            {!!profile?.fan_of && <ClubBox code={profile.fan_of} size={34} pill />}
            {/* The client asked for a ranking among supporters of your own club.
                It lives here rather than as a sixth tile so the 2 + 3 grid below
                stays exactly as designed. */}
            {!!dashboard?.fanRank && !!fanClubName && (
              <Text style={styles.fanRank}>
                #{dashboard.fanRank} blandt {fanClubName}-fans
              </Text>
            )}
          </View>
        </View>
      </View>

      {/* ── Samlet / Runde, and which season ─────────── */}
      <View style={styles.controls}>
        <View style={styles.toggle}>
          {(["overall", "round"] as View_[]).map((v) => (
            <Pressable
              key={v}
              style={[styles.toggleItem, view === v && styles.toggleItemActive]}
              onPress={() => setView(v)}
              accessibilityRole="button"
              accessibilityState={{ selected: view === v }}
            >
              <Text style={[styles.toggleText, view === v && styles.toggleTextActive]}>{v === "overall" ? "SAMLET" : "RUNDE"}</Text>
            </Pressable>
          ))}
        </View>

        <View>
          <Pressable style={styles.seasonBtn} onPress={() => setSeasonOpen((o) => !o)} accessibilityRole="button">
            <Text style={styles.seasonText}>{season?.name ?? "—"}</Text>
            <IconChevronDown size={16} color={CLOUD} />
          </Pressable>
          {seasonOpen && (
            <View style={styles.seasonMenu}>
              {(seasons ?? []).map((s) => (
                <Pressable
                  key={s.id}
                  style={styles.seasonOption}
                  onPress={() => {
                    setPickedSeasonId(s.id);
                    setSeasonOpen(false);
                  }}
                >
                  <Text style={[styles.seasonOptionText, s.id === seasonId && styles.seasonOptionTextActive]}>{s.name}</Text>
                </Pressable>
              ))}
            </View>
          )}
        </View>
      </View>

      {/* ── Round picker (Runde view only) ───────────── */}
      {view === "round" && (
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

      {/* ── Two headline figures ─────────────────────── */}
      <View style={styles.rowTwo}>
        <Stat value={show(headline.rank, "#")} label={headline.rankLabel} delta={delta(headline.rank, headline.rankPrev)} preferLower wide />
        <Stat value={show(headline.points)} label={headline.pointsLabel} delta={delta(headline.points, headline.pointsPrev)} wide />
      </View>

      {/* ── Three season figures ─────────────────────── */}
      <View style={styles.rowThree}>
        <Stat value={show(pletskud)} label="PLETSKUD" icon={<IconTargetArrow size={22} color={GOLD} />} />
        <Stat value={outcomePct} label={"KORREKT\n1-X-2"} />
        <Stat value={perRound} label={"POINT\nPR. RUNDE"} />
      </View>

      {/* ── Trophies (not shipped yet) ───────────────── */}
      <Text style={styles.trophyHeading}>TROFÆER</Text>
      <Text style={styles.comingSoon}>Kommer snart</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  page: { padding: 24, gap: 16 },
  eyebrow: { fontFamily: "InterBold", fontSize: 11, letterSpacing: 1.4, color: GOLD },

  hero: { flexDirection: "row", alignItems: "center", gap: 20 },
  heroPhone: { gap: 14 },
  heroText: { flexShrink: 1, gap: 10 },
  heroTextPhone: { gap: 8 },
  name: { fontFamily: "Anton", fontSize: 38, color: CLOUD, lineHeight: 42 },
  namePhone: { fontSize: 28, lineHeight: 32 },
  heroMeta: { flexDirection: "row", alignItems: "center", gap: 12, flexWrap: "wrap" },
  heroMetaPhone: { gap: 8 },
  fanRank: { fontFamily: "InterSemiBold", fontSize: 12.5, color: GRAY },

  controls: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 12, flexWrap: "wrap", zIndex: 20 },
  toggle: { flexDirection: "row", backgroundColor: PANEL, borderRadius: 999, padding: 5, gap: 4 },
  toggleItem: { paddingVertical: 9, paddingHorizontal: 22, borderRadius: 999, _web: { cursor: "pointer" as never } },
  toggleItemActive: { backgroundColor: GOLD },
  toggleText: { fontFamily: "InterBold", fontSize: 12.5, letterSpacing: 1, color: CLOUD },
  toggleTextActive: { color: DARK },

  seasonBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    backgroundColor: PANEL,
    borderRadius: 999,
    paddingVertical: 12,
    paddingHorizontal: 20,
    _web: { cursor: "pointer" as never },
  },
  seasonText: { fontFamily: "InterSemiBold", fontSize: 13, color: CLOUD },
  seasonMenu: {
    position: "absolute",
    top: "110%",
    right: 0,
    minWidth: 150,
    backgroundColor: PANEL,
    borderWidth: 1,
    borderColor: BORDER,
    borderRadius: 12,
    paddingVertical: 6,
    zIndex: 30,
  },
  seasonOption: { paddingVertical: 10, paddingHorizontal: 16, _web: { cursor: "pointer" as never } },
  seasonOptionText: { fontFamily: "Inter", fontSize: 13, color: CLOUD },
  seasonOptionTextActive: { fontFamily: "InterSemiBold", color: GOLD },

  roundNav: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    alignSelf: "center",
    gap: 6,
    backgroundColor: PANEL,
    borderWidth: 1,
    borderColor: BORDER,
    borderRadius: 999,
    paddingVertical: 6,
    paddingHorizontal: 8,
  },
  roundNavBtn: { width: 34, height: 34, borderRadius: 999, alignItems: "center", justifyContent: "center", _web: { cursor: "pointer" as never } },
  roundNavBtnOff: { opacity: 0.4 },
  roundNavLabel: { fontFamily: "InterSemiBold", fontSize: 14, color: CLOUD, minWidth: 96, textAlign: "center" },

  /* Fixed column counts, not auto-fit: "besides each other" is the whole point of
     the layout, so these must not reflow to one-per-row on a narrow phone. The
     row/flex base is what native falls back to, since `display: grid` is web-only. */
  rowTwo: {
    flexDirection: "row",
    gap: 14,
    _web: { display: "grid" as never, gridTemplateColumns: "repeat(2, 1fr)" as never, gap: 14 },
  },
  rowThree: {
    flexDirection: "row",
    gap: 10,
    _web: { display: "grid" as never, gridTemplateColumns: "repeat(3, 1fr)" as never, gap: 10 },
  },
  stat: {
    flex: 1,
    minWidth: 0,
    backgroundColor: PANEL,
    borderRadius: 18,
    paddingVertical: 20,
    paddingHorizontal: 10,
    gap: 8,
    alignItems: "center",
    justifyContent: "center",
  },
  statWide: { paddingVertical: 26, paddingHorizontal: 16 },
  statValueRow: { flexDirection: "row", alignItems: "center", gap: 8 },
  statValue: { fontFamily: "Anton", fontSize: 34, color: GOLD },
  statValueWide: { fontSize: 46 },
  statValuePhone: { fontSize: 27 },
  statValueWidePhone: { fontSize: 38 },
  statLabel: { fontFamily: "Inter", fontSize: 11.5, letterSpacing: 0.9, color: CLOUD, textAlign: "center", lineHeight: 16 },

  trophyHeading: { fontFamily: "Anton", fontSize: 30, color: CLOUD, textAlign: "center", marginTop: 20, letterSpacing: 0.5 },
  comingSoon: { fontFamily: "Inter", fontSize: 14, color: GRAY, textAlign: "center", marginTop: -4 },
});
