import { queryClient } from "@/api/client";
import { getFixturesLeaderboard, getFixturesLeagues, useFixturesActiveSeasonId, useFixturesLatestRound } from "@/api/fixtures";
import { useUserProfileId } from "@/api/profile";
import { DrawerButton } from "@/components/DrawerButton";
import { headerPrimary } from "@/constants/headerOptions";
import { background } from "@/theme/color/background";
import { core } from "@/theme/color/core";
import { font } from "@/theme/font";
import { family } from "@/theme/font/family";
import { size } from "@/theme/font/size";
import { Drawer } from "expo-router/drawer";

export default function Layout() {
  const userProfileId = useUserProfileId();
  const { data: seasonId } = useFixturesActiveSeasonId();
  const { data: latestRound } = useFixturesLatestRound();

  const prefetchQueries = async () => {
    const roundNumber = latestRound?.number;

    if (latestRound) {
      await queryClient.prefetchInfiniteQuery({
        queryKey: ["fixtures_stats_overall", latestRound.season_id, latestRound.number],
        queryFn: ({ pageParam }) => getFixturesLeaderboard({ pageParam, seasonId: latestRound?.season_id, roundNumber: latestRound?.number }),
        initialPageParam: 1,
      });
    }

    await queryClient.prefetchQuery({
      queryKey: ["fixtures_leagues", userProfileId, seasonId, roundNumber],
      queryFn: () => {
        if (!seasonId || !roundNumber) return undefined;
        return getFixturesLeagues({ seasonId, roundNumber });
      },
    });
  };

  return (
    <Drawer
      screenOptions={({ navigation }) => ({
        drawerActiveTintColor: core["purple-100"],
        drawerInactiveTintColor: core["purple-100"],
        drawerLabelStyle: { fontSize: size[4], fontFamily: family.Inter },
        drawerActiveBackgroundColor: core["purple-700"],
        drawerContentStyle: { backgroundColor: background.light.header },
        headerStyle: { backgroundColor: background.light.header },
        headerShadowVisible: false,
        headerLeft: () => (
          <DrawerButton
            onPress={async () => {
              navigation.openDrawer();
              await prefetchQueries();
            }}
          />
        ),
        headerTitleStyle: { color: `${core["purple-100"]}ff`, fontFamily: font.family.Inter },
      })}
    >
      <Drawer.Screen
        name="index"
        options={{
          drawerLabel: "Oversigt",
          ...headerPrimary,
          headerTitleStyle: { color: `${core["purple-100"]}00` },
        }}
      />
      <Drawer.Screen
        name="prizes"
        options={{
          drawerLabel: "Præmier",
          title: "Præmier",
        }}
      />
      <Drawer.Screen
        name="rules"
        options={{
          drawerLabel: "Regler",
          title: "Regler",
        }}
      />
      <Drawer.Screen
        name="leaderboard"
        options={{
          title: "Stilling",
        }}
      />
      <Drawer.Screen
        name="league"
        options={{
          title: "Venneligaer",
          headerShown: false,
        }}
        listeners={({ navigation }) => ({
          drawerItemPress: (e) => {
            e.preventDefault();
            // Navigate to the league index, resetting the stack
            navigation.navigate("league", { screen: "index" });
          },
        })}
      />
      <Drawer.Screen
        name="challenge"
        options={{
          title: "Challenge",
        }}
      />
    </Drawer>
  );
}
