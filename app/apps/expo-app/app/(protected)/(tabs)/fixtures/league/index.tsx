import { useFixturesActiveSeasonId, useFixturesLeagues } from "@/api/fixtures";
import { Button } from "@/components/Button";
import { LeagueSummary } from "@/components/fixtures/LeagueSummary";
import { Icon } from "@/components/icon/Icon";
import { Screen } from "@/components/Screen";
import { Text } from "@/components/text/Text";
import { useSubscribe } from "@/services/subscription/useSubscribe";
import { track } from "@/tracking";
import { useRoundNumber } from "@/utils/useRoundNumber";
import { useIsMember } from "@/utils/useUserProfile";
import { router, useNavigation } from "expo-router";
import { useEffect } from "react";
import { View } from "react-native";
import { StyleSheet } from "react-native-unistyles";
import { HeaderButton, HeaderButtons } from "react-navigation-header-buttons";

export default function Leagues() {
  const navigation = useNavigation();
  const isMember = useIsMember();
  const subscribe = useSubscribe();
  const { data: seasonId } = useFixturesActiveSeasonId();
  const { data: roundNumber } = useRoundNumber();
  const { data, isFetched } = useFixturesLeagues({ seasonId, roundNumber });

  const handleCreateLeague = () => {
    const canCreateLeague = isMember;

    track("FIXTURES_INITIALIZE_CREATE_LEAGUE_ATTEMPT", {
      success: canCreateLeague,
    });

    if (!canCreateLeague) {
      subscribe({
        source: "fixtures",
      });
      return;
    }

    router.push("/fixtures/league/create");
  };

  useEffect(() => {
    navigation.setOptions({
      headerRight: () => (
        <HeaderButtons preset="stackHeader">
          <HeaderButton title="create" onPress={handleCreateLeague} renderButton={() => <Icon name="Plus" size="xs" />} />
        </HeaderButtons>
      ),
    });
  }, [navigation]);

  return (
    <Screen>
      {isFetched && (
        <>
          <Text align="center" style={styles.description} variant="body">
            Med venneligaer kan du dyste mod dine venner i jeres helt egen ligatabel.
          </Text>

          <View style={styles.content}>{data && data.map((league) => <LeagueSummary key={league.id} {...league} />)}</View>

          <Button onPress={() => router.push("/fixtures/league/find")} iconProps={{ name: "Search" }}>
            Find venneliga
          </Button>
        </>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create((theme) => ({
  description: {
    maxWidth: "80%",
    alignSelf: "center",
    marginBottom: theme.spacing.core[200],
  },
  content: {
    marginBottom: theme.spacing.core[200],
  },
}));
