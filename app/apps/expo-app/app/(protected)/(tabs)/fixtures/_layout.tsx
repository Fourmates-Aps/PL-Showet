import { useEffect } from "react";
// eslint-disable-next-line no-restricted-imports -- mirrors the web fixtures layout, which styles RN primitives directly.
import { Pressable, ScrollView, Text, View } from "react-native";
import { StyleSheet } from "react-native-unistyles";
import { Stack, usePathname, useRouter } from "expo-router";
import { queryClient } from "@/api/client";
import { getFixturesLeaderboard, getFixturesLeagues, useFixturesActiveSeasonId, useFixturesLatestRound } from "@/api/fixtures";
import { useUserProfileId } from "@/api/profile";
import { GOLD } from "@/components/fixtures/palette";

/**
 * Fixtures section navigation.
 *
 * This was a Drawer with its own header and hamburger. With the app-wide header
 * above it that meant two stacked bars and two hamburgers, so it now uses the
 * same horizontal pill row the website does — order and wording taken verbatim
 * from `_layout.web.tsx`: play first, then how you are doing, then who you are
 * doing it against, then the reference pages.
 *
 * Every screen the drawer reached is still here. `dashboard` is newly linked
 * (the website has always shown it; the drawer never did), and `challenge` is
 * deliberately unlinked, matching the website's own commented-out entry — the
 * route still exists and still renders its "in the workshop" notice.
 *
 * The drawer prefetched the leaderboard and league queries when it was opened.
 * There is no open event any more, so that now runs once when the section
 * mounts — same queries, same warm cache, just triggered by arriving rather than
 * by reaching for the menu.
 */

const TABS: { label: string; path: string }[] = [
  { label: "Spil", path: "/fixtures" },
  { label: "Dashboard", path: "/fixtures/dashboard" },
  { label: "Stillingen", path: "/fixtures/leaderboard" },
  { label: "Venneligaer", path: "/fixtures/league" },
  { label: "Præmier", path: "/fixtures/prizes" },
  { label: "Regler", path: "/fixtures/rules" },
];

export default function FixturesLayout() {
  const pathname = usePathname();
  const router = useRouter();

  const userProfileId = useUserProfileId();
  const { data: seasonId } = useFixturesActiveSeasonId();
  const { data: latestRound } = useFixturesLatestRound();

  useEffect(() => {
    const roundNumber = latestRound?.number;

    if (latestRound) {
      queryClient.prefetchInfiniteQuery({
        queryKey: ["fixtures_stats_overall", latestRound.season_id, latestRound.number],
        queryFn: ({ pageParam }) => getFixturesLeaderboard({ pageParam, seasonId: latestRound.season_id, roundNumber: latestRound.number }),
        initialPageParam: 1,
      });
    }

    queryClient.prefetchQuery({
      queryKey: ["fixtures_leagues", userProfileId, seasonId, roundNumber],
      queryFn: () => {
        if (!seasonId || !roundNumber) return undefined;
        return getFixturesLeagues({ seasonId, roundNumber });
      },
    });
  }, [latestRound, seasonId, userProfileId]);

  return (
    <View style={styles.container}>
      <View style={styles.tabBar}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.tabBarInner}>
          {TABS.map((tab) => {
            const isActive = pathname === tab.path || (tab.path !== "/fixtures" && pathname.startsWith(tab.path));
            return (
              <Pressable
                key={tab.path}
                style={[styles.pill, isActive && styles.pillActive]}
                onPress={() => router.push(tab.path as never)}
                accessibilityRole="button"
                accessibilityState={{ selected: isActive }}
              >
                <Text style={[styles.pillText, isActive && styles.pillTextActive]}>{tab.label}</Text>
              </Pressable>
            );
          })}
        </ScrollView>
      </View>

      <View style={styles.content}>
        <Stack screenOptions={{ headerShown: false, contentStyle: styles.screen }} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    flexDirection: "column",
    backgroundColor: "#0D0013",
  },
  tabBar: {
    borderBottomWidth: 1,
    borderBottomColor: "rgba(255,255,255,0.06)",
    backgroundColor: "#0D0013",
  },
  tabBarInner: {
    flexDirection: "row",
    gap: 8,
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  pill: {
    borderRadius: 20,
    paddingVertical: 8,
    paddingHorizontal: 18,
    backgroundColor: "rgba(255,255,255,0.05)",
  },
  pillActive: {
    backgroundColor: GOLD,
  },
  pillText: {
    fontFamily: "InterSemiBold",
    fontSize: 11,
    color: "rgba(250,249,251,0.55)",
    letterSpacing: 0.5,
  },
  pillTextActive: {
    color: "#0D0013",
  },
  content: {
    flex: 1,
  },
  screen: {
    backgroundColor: "#0D0013",
  },
});
