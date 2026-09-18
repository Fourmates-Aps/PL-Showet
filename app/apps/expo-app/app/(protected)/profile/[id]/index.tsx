import { useFixturesLifetimeStats, useFixturesMatches, useFixturesRounds, useFixturesSeason, useFixturesStats } from "@/api/fixtures";
import { useFollowing, useFollowProfile, useProfile, useUnfollowProfile, useUserProfile } from "@/api/profile";
import { Avatar } from "@/components/Avatar";
import { MembersIcon } from "@/components/MembersIcon";
import { ProfileMatches } from "@/components/profile/ProfileMatches";
import { FixturesRound, FixturesStats } from "@/types/Fixtures";
import { ClubBox } from "@/components/ClubBox";
import { useRouteId } from "@/utils/useRouteId";
import { useSelectSeason } from "@/utils/useSelectSeason";
import { IconArrowLeft, IconArrowRight, IconCheck, IconLock, IconPlus, IconX } from "@tabler/icons-react-native";
import { router } from "expo-router";
import { useEffect, useState } from "react";
import { useIsMember } from "@/utils/useUserProfile";
// eslint-disable-next-line no-restricted-imports -- mirrors the web profile screen, which styles RN primitives directly.
import { Pressable, ScrollView, Text, useWindowDimensions, View } from "react-native";
import { StyleSheet } from "react-native-unistyles";
import { LinearGradient } from "expo-linear-gradient";

/**
 * Native twin of `profile/[id]/index.web.tsx` — another player's profile.
 *
 * The whole screen is the site's: the hero, the follow pill, the follower
 * counts, the round navigation, the lifetime tiles and the guesses (or the
 * paywall in their place). It replaces the shared `Profile` component, which
 * was the app's older stats layout.
 *
 * Two CSS effects are restated for native:
 *
 *   • The page's `linear-gradient(160deg, …)` ground is drawn with
 *     `expo-linear-gradient` from the same three stops.
 *   • The gold halo behind the avatar is a `filter: blur(30px)` on the web.
 *     There is no filter here, so it is the same circle at a lower opacity and
 *     a wider radius — the same soft glow without the blur pass.
 */

const DARK = "#0E0A16";
const PANEL = "#1C1625";
const GOLD = "#F2C94C";
const GRAY = "#9CA3AF";
const CLOUD = "#FAF9FB";
const BORDER = "rgba(255,255,255,0.08)";

/** Mirrors StatsOverview.getStats — resolve the stat row for the selected round,
 * falling back to the next round when the newest one has no data yet. */
const getStats = (roundIndex: number, rounds?: FixturesRound[], stats?: FixturesStats[]): FixturesStats | null => {
  if (!rounds || !stats) return null;
  const round = rounds[roundIndex];
  if (!round) return null;
  const data = stats.find((s) => s.round_number === round.number && s.season_id === round.season_id);
  if (!data && roundIndex === 0) {
    const fallback = getStats(roundIndex + 1, rounds, stats);
    if (!fallback) return null;
    return { ...fallback, rank: 0 };
  }
  return data ?? null;
};

/** Branded follow toggle — same follow/unfollow logic as components/profile/FollowButton,
 * restyled for the dark hero. Hides on your own profile. */
function FollowPill({ profileId }: { profileId: string | null }) {
  const { data: profile } = useProfile(profileId);
  const { data: user } = useUserProfile();
  const { data: following } = useFollowing(user?.id);
  const followProfile = useFollowProfile(profile);
  const unfollowProfile = useUnfollowProfile(profile);

  if (!user || !profile || profile.id === user.id) return null;

  const isFollowing = !!following && following.some((f) => f?.profile?.id === profile.id);
  const isLoading = followProfile.isPending || unfollowProfile.isPending;

  const onPress = () => {
    if (isLoading) return;
    if (isFollowing) unfollowProfile.mutateAsync();
    else followProfile.mutateAsync();
  };

  return (
    <Pressable style={[styles.followBtn, isFollowing && styles.followBtnActive]} onPress={onPress} accessibilityRole="button">
      {isFollowing ? <IconCheck size={15} color={DARK} strokeWidth={3} /> : <IconPlus size={15} color={GOLD} strokeWidth={3} />}
      <Text style={[styles.followText, isFollowing && styles.followTextActive]}>{isFollowing ? "Følger" : "Følg"}</Text>
    </Pressable>
  );
}

const StatTile = ({ value, label, compact }: { value: string; label: string; compact?: boolean }) => (
  <View style={[styles.tile, compact && styles.tileCompact]}>
    <Text style={[styles.tileValue, compact && styles.tileValueCompact]} numberOfLines={1} adjustsFontSizeToFit>
      {value}
    </Text>
    <Text style={[styles.tileLabel, compact && styles.tileLabelCompact]} numberOfLines={2}>
      {label}
    </Text>
  </View>
);

export default function ProfileWeb() {
  const { id } = useRouteId();
  const { width } = useWindowDimensions();
  const isPhone = width < 560;

  const { data: profile, isError } = useProfile(id);
  const { data: lifetime } = useFixturesLifetimeStats(id);
  const { seasonId } = useSelectSeason({ shouldSetHeaderRightButton: false });
  const { data: season } = useFixturesSeason(seasonId);
  const { data: rounds } = useFixturesRounds(seasonId, true);
  const { data: fixturesStats } = useFixturesStats({ userId: id, seasonId });

  const [roundIndex, setRoundIndex] = useState(0);
  useEffect(() => setRoundIndex(0), [seasonId]);

  const round = rounds?.[roundIndex] ?? null;
  const roundNumber = round?.number;
  const canOlder = roundIndex < (rounds?.length ?? 0) - 1;
  const canNewer = roundIndex > 0;
  const roundPrefix = season && !season.active ? `${season.name} · ` : "";

  const { data: matches = [] } = useFixturesMatches({ roundNumber, seasonId, userId: id });

  const profileIsMember = !!profile?.is_member || !!profile?.is_legacy_member;
  /* The VIEWER's membership, not the profile owner's — it decides whether the
     guesses are unlocked. Free viewers get the stats above and a paywall in
     their place. */
  const viewerIsMember = useIsMember();

  const roundStats = getStats(roundIndex, rounds, fixturesStats);
  const hasRoundStats = !!roundStats && !!roundStats.total_points && !!roundStats.overall_rank;

  // Lifetime tiles
  const lifetimeTiles =
    lifetime && lifetime.submissions
      ? [
          { value: `${Math.round((lifetime.points! / lifetime.submissions) * 100) / 100}`, label: "Point pr. bud" },
          { value: `${lifetime.correct_results ?? 0}`, label: "Pletskud" },
          { value: `${Math.round((lifetime.correct_outcomes! / lifetime.submissions) * 1000) / 10}%`, label: "Korrekt 1-X-2" },
        ]
      : null;

  const hasAnyFixtures = !!lifetimeTiles || hasRoundStats || matches.length > 0;

  return (
    <View style={styles.root}>
      <LinearGradient
        colors={GROUND_COLORS}
        locations={GROUND_LOCATIONS}
        start={{ x: 0.15, y: 0 }}
        end={{ x: 0.85, y: 1 }}
        style={StyleSheet.absoluteFillObject}
      />
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <Pressable style={styles.closeBtn} onPress={() => router.back()} accessibilityRole="button" accessibilityLabel="Luk">
          <IconX size={18} color={GRAY} />
        </Pressable>

        {/* ── Hero ─────────────────────────────────────── */}
        <View style={styles.hero}>
          <View style={styles.avatarWrap}>
            <View style={styles.avatarGlow} />
            <View style={styles.avatarRing}>
              <Avatar profile={profile ?? null} size={isPhone ? "xxl" : "xxxl"} shouldDisplayMembersIcon={false} />
            </View>
            {profileIsMember && (
              <View style={styles.crown}>
                <MembersIcon size="m" />
              </View>
            )}
          </View>

          <Text style={[styles.name, isPhone && styles.namePhone]} numberOfLines={1}>
            {profile?.public_name ?? "—"}
          </Text>

          {!!profile?.fan_of && <ClubBox code={profile.fan_of} size={34} pill style={styles.fanBox} />}

          <View style={styles.followerRow}>
            <Pressable
              style={styles.followerPill}
              onPress={() => router.push({ pathname: "/profile/[id]/followers", params: { id: id ?? "" } })}
            >
              <Text style={styles.followerNum}>{profile?.followers ?? 0}</Text>
              <Text style={styles.followerLabel}>Følgere</Text>
            </Pressable>
            <View style={styles.followerDivider} />
            <Pressable
              style={styles.followerPill}
              onPress={() => router.push({ pathname: "/profile/[id]/following", params: { id: id ?? "" } })}
            >
              <Text style={styles.followerNum}>{profile?.following ?? 0}</Text>
              <Text style={styles.followerLabel}>Følger</Text>
            </Pressable>
          </View>

          <FollowPill profileId={id} />
        </View>

        {/* ── Lifetime stats ───────────────────────────── */}
        {!!lifetimeTiles && (
          <View style={styles.section}>
            <Text style={styles.sectionLabel}>KARRIERE</Text>
            <View style={styles.tileRow}>
              {lifetimeTiles.map((t) => (
                <StatTile key={t.label} value={t.value} label={t.label} compact />
              ))}
            </View>
          </View>
        )}

        {/* ── Round selector + round stats ─────────────── */}
        {!!rounds?.length && (
          <View style={styles.section}>
            <View style={styles.roundBar}>
              <Pressable
                style={[styles.roundArrow, !canOlder && styles.roundArrowOff]}
                disabled={!canOlder}
                onPress={() => setRoundIndex((i) => Math.min(i + 1, (rounds?.length ?? 1) - 1))}
              >
                <IconArrowLeft size={18} color={CLOUD} />
              </Pressable>
              <Text style={styles.roundTitle}>
                {roundPrefix}Runde {round?.number ?? "—"}
              </Text>
              <Pressable
                style={[styles.roundArrow, !canNewer && styles.roundArrowOff]}
                disabled={!canNewer}
                onPress={() => setRoundIndex((i) => Math.max(i - 1, 0))}
              >
                <IconArrowRight size={18} color={CLOUD} />
              </Pressable>
            </View>

            {hasRoundStats ? (
              <View style={styles.tileGrid}>
                <StatTile value={`${roundStats!.total_points}`} label="Point total" />
                <StatTile value={`${roundStats!.overall_rank}`} label="Placering" />
                <StatTile value={`${roundStats!.points ?? 0}`} label="Rundepoint" />
                <StatTile value={`${roundStats!.rank ?? 0}`} label="Rundeplacering" />
              </View>
            ) : (
              <Text style={styles.emptyHint}>Ingen point i denne runde endnu.</Text>
            )}
          </View>
        )}

        {/* ── Bud (this player's guesses for the round) ──────────
          Paid viewers get the same shared match list as the native app: a
          started game shows the pick, a game that has not kicked off shows "?"
          (the opponent's unstarted picks are withheld by RLS, so nothing leaks).
          Free viewers see the stats above and a paywall in place of the guesses. */}
        {matches.length > 0 && (
          <View style={styles.section}>
            <Text style={styles.sectionLabel}>BUD</Text>
            {viewerIsMember ? (
              <View style={styles.matchesCard}>
                <ProfileMatches userId={id} seasonId={seasonId} roundNumber={roundNumber} />
              </View>
            ) : (
              <Pressable
                style={styles.paywall}
                onPress={() => router.push("/member")}
                accessibilityRole="button"
                accessibilityLabel="Bliv medlem"
              >
                <View style={styles.paywallIcon}>
                  <IconLock size={22} color={GOLD} />
                </View>
                <Text style={styles.paywallTitle}>Kun for medlemmer</Text>
                <Text style={styles.paywallBody}>Medlemmer af PL Klubben kan se andre spilleres bud, så snart kampene er startet.</Text>
                <View style={styles.paywallBtn}>
                  <Text style={styles.paywallBtnText}>Bliv medlem</Text>
                </View>
              </Pressable>
            )}
          </View>
        )}

        {!hasAnyFixtures && !isError && <Text style={styles.emptyState}>Ingen Fixtures-aktivitet endnu.</Text>}

        {isError && <Text style={styles.emptyState}>Kunne ikke hente profil.</Text>}
      </ScrollView>
    </View>
  );
}

/* linear-gradient(160deg, #1c0f2b 0%, #14031f 58%, #0d0013 100%) */
const GROUND_COLORS: readonly [string, string, ...string[]] = ["#1c0f2b", "#14031f", "#0d0013"];
const GROUND_LOCATIONS: readonly [number, number, ...number[]] = [0, 0.58, 1];

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: DARK,
  },
  content: {
    paddingHorizontal: 24,
    paddingTop: 48,
    paddingBottom: 36,
    alignItems: "center",
  },

  closeBtn: {
    position: "absolute",
    top: 16,
    right: 16,
    width: 36,
    height: 36,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: BORDER,
    alignItems: "center",
    justifyContent: "center",
    zIndex: 10,
  },

  // ── Hero ──────────────────────────────────────────
  hero: {
    alignItems: "center",
    width: "100%",
    maxWidth: 560,
  },
  avatarWrap: {
    position: "relative",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 20,
  },
  /* The web blurs this by 30px; without a filter, a wider and fainter circle
     reads as the same halo. */
  avatarGlow: {
    position: "absolute",
    width: 190,
    height: 190,
    borderRadius: 95,
    backgroundColor: "rgba(242,201,76,0.10)",
  },
  avatarRing: {
    padding: 3,
    borderRadius: 999,
    backgroundColor: GOLD,
    boxShadow: "0 10px 26px rgba(0,0,0,0.4)",
  },
  crown: { position: "absolute", top: -4, right: -4 },

  name: {
    fontFamily: "Anton",
    fontSize: 32,
    letterSpacing: 0.5,
    color: CLOUD,
    textTransform: "uppercase",
    textAlign: "center",
    marginBottom: 12,
  },
  namePhone: { fontSize: 26 },
  fanBox: { marginBottom: 20 },

  followerRow: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "rgba(255,255,255,0.04)",
    borderWidth: 1,
    borderColor: BORDER,
    borderRadius: 14,
    marginBottom: 20,
  },
  followerPill: {
    flexDirection: "row",
    alignItems: "baseline",
    gap: 6,
    paddingVertical: 12,
    paddingHorizontal: 22,
  },
  followerNum: { fontFamily: "Anton", fontSize: 18, color: CLOUD },
  followerLabel: { fontFamily: "Inter", fontSize: 13, color: GRAY },
  followerDivider: { width: 1, alignSelf: "stretch", backgroundColor: BORDER, marginVertical: 10 },

  followBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 7,
    borderWidth: 1.5,
    borderColor: GOLD,
    borderRadius: 999,
    paddingVertical: 10,
    paddingHorizontal: 24,
  },
  followBtnActive: { backgroundColor: GOLD, borderColor: GOLD },
  followText: { fontFamily: "InterSemiBold", fontSize: 13.5, color: GOLD, letterSpacing: 0.3 },
  followTextActive: { color: DARK },

  // ── Sections ──────────────────────────────────────
  section: { width: "100%", maxWidth: 560, marginTop: 34 },
  sectionLabel: { fontFamily: "InterSemiBold", fontSize: 10, letterSpacing: 2, color: GRAY, marginBottom: 14, textAlign: "center" },

  tileRow: { flexDirection: "row", gap: 10 },
  tileGrid: { flexDirection: "row", flexWrap: "wrap", gap: 12 },
  tile: {
    flexGrow: 1,
    flexBasis: 0,
    minWidth: 150,
    backgroundColor: PANEL,
    borderWidth: 1,
    borderColor: BORDER,
    borderRadius: 16,
    paddingVertical: 20,
    paddingHorizontal: 14,
    alignItems: "center",
    gap: 6,
  },
  tileValue: { fontFamily: "Anton", fontSize: 26, color: GOLD },
  tileLabel: { fontFamily: "Inter", fontSize: 12, color: GRAY, textAlign: "center", lineHeight: 16 },
  /* Same tile, without the 150px floor that makes three of them overflow a phone. */
  tileCompact: { minWidth: 0, paddingHorizontal: 6 },
  tileValueCompact: { fontSize: 22 },
  tileLabelCompact: { fontSize: 11, lineHeight: 15 },

  // ── Round selector ────────────────────────────────
  roundBar: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    backgroundColor: "rgba(255,255,255,0.04)",
    borderWidth: 1,
    borderColor: BORDER,
    borderRadius: 14,
    paddingHorizontal: 10,
    paddingVertical: 10,
    marginBottom: 16,
  },
  roundArrow: {
    width: 40,
    height: 40,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
  },
  roundArrowOff: { opacity: 0.3 },
  roundTitle: { fontFamily: "InterSemiBold", fontSize: 15, color: CLOUD },

  emptyHint: { fontFamily: "Inter", fontSize: 13, color: GRAY, textAlign: "center", paddingVertical: 8 },

  // ── Matches ───────────────────────────────────────
  /* Dark to match the rest of the platform. The shared Fixture rows are built for
     the app's dark theme — their "Stats" toggle uses foreground.primary (light),
     which was near-invisible on the old white card. */
  matchesCard: {
    backgroundColor: PANEL,
    borderWidth: 1,
    borderColor: BORDER,
    borderRadius: 16,
    overflow: "hidden",
    paddingVertical: 8,
  },

  // ── Paywall (free viewers) ────────────────────────
  paywall: {
    alignItems: "center",
    backgroundColor: PANEL,
    borderWidth: 1,
    borderColor: BORDER,
    borderRadius: 16,
    paddingVertical: 30,
    paddingHorizontal: 24,
    gap: 10,
  },
  paywallIcon: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: "rgba(242,201,76,0.14)",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 4,
  },
  paywallTitle: { fontFamily: "Anton", fontSize: 20, color: CLOUD, letterSpacing: 0.3, textTransform: "uppercase" },
  paywallBody: { fontFamily: "Inter", fontSize: 13, color: GRAY, textAlign: "center", lineHeight: 19, maxWidth: 340 },
  paywallBtn: {
    marginTop: 8,
    backgroundColor: GOLD,
    borderRadius: 999,
    paddingVertical: 11,
    paddingHorizontal: 26,
  },
  paywallBtnText: { fontFamily: "InterSemiBold", fontSize: 13.5, color: DARK, letterSpacing: 0.3 },

  emptyState: { fontFamily: "Inter", fontSize: 14, color: GRAY, textAlign: "center", marginTop: 40 },
});
