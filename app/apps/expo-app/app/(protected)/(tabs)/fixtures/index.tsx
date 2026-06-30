import { useFixturesMatchdays, useFixturesStats, useFixturesSubmissions, useUpdateFixturesSubmissions } from "@/api/fixtures";
import { useUserProfileId } from "@/api/profile";
import { Button } from "@/components/Button";
import { Countdown } from "@/components/fixtures/Countdown";
import { Fixture } from "@/components/fixtures/Fixture";
import { EmptyFixtures } from "@/components/fixtures/FixtureSkeleton";
import { FixturesLogo } from "@/components/fixtures/FixturesLogo";
import { getWeekdayTitle } from "@/components/fixtures/getWeekdayTitle";
import { NotificationsNudging } from "@/components/fixtures/NotificationsNudging";
import { StatsOverview } from "@/components/fixtures/stats/StatsOverview";
import { Heading } from "@/components/Heading";
import { Message } from "@/components/Message";
import { RefreshControl } from "@/components/RefreshControl";
import { Screen } from "@/components/Screen";
import { Text } from "@/components/text/Text";
import { showToast } from "@/components/Toast";
import { log } from "@/logging";
import { dimension } from "@/theme/dimension";
import { track } from "@/tracking";
import { isIOS, isWeb } from "@/utils/isIOS";
import { useConfig } from "@/utils/useConfig";
import { useReviewNudging } from "@/utils/useReviewNudging";
import { useSelectRound } from "@/utils/useSelectRound";
import { useSelectSeason } from "@/utils/useSelectSeason";
import { wait } from "@/utils/wait";
import { useEffect, useState } from "react";
import { Keyboard, TextInput, View } from "react-native";
import { Pressable as RNPressable } from "react-native-gesture-handler";
import { StyleSheet } from "react-native-unistyles";

const bottomOffset = isIOS ? dimension.fixtures.height + dimension.fixtures.marginBottom : dimension.fixtures.marginBottom;

export default function Fixtures() {
  const userId = useUserProfileId();
  const reviewNudging = useReviewNudging();
  const { seasonId, isSeasonActive, SelectSeasonModal } = useSelectSeason();
  const { roundIndex, round, refetchRounds, SelectRound } = useSelectRound({ seasonId });
  const [shouldDisplayLoading, setShouldDisplayLoading] = useState(false);
  const [isConfirmationMessageVisible, setIsConfirmationMessageVisible] = useState(false);

  const { shouldDisplayFixtures, refetch: refetchConfig, ...config } = useConfig();

  const {
    data: matchdays = [],
    refetch: refetchFixtures,
    ...fixtures
  } = useFixturesMatchdays({ roundNumber: round?.number, seasonId, userId: userId });
  const { mutateAsync: updateFixturesSubmissions } = useUpdateFixturesSubmissions();
  const { data: submissions } = useFixturesSubmissions({ userId: userId, roundNumber: round?.number, seasonId });
  const { refetch: refetchStats } = useFixturesStats({ userId, seasonId });

  const shouldDisplayCountdown = !!round && roundIndex === 0;

  useEffect(() => {
    setTimeout(() => {
      setShouldDisplayLoading(true);
    }, 1000);
  }, []);

  const handlePressOutside = () => {
    Keyboard.dismiss();
    // inputRef.current?.blur();
  };

  const handleRefresh = () => {
    refetchRounds();
    refetchFixtures();
    refetchConfig();
    refetchStats();
  };

  if (!shouldDisplayFixtures) {
    return (
      <Screen
        variant="bare"
        keyboardShouldPersistTaps="always"
        refreshControl={<RefreshControl refreshing={config.isRefetching} onRefresh={refetchConfig} progressViewOffset={0} />}
      >
        <FixturesLogo />
        <Message>Fixtures er netop i gang med at blive opdateret. Vi vender snart tilbage!</Message>
      </Screen>
    );
  }

  const displayConfirmationMessageWeb = async () => {
    setIsConfirmationMessageVisible(true);
    await wait(3000);
    setIsConfirmationMessageVisible(false);
  };

  const handleSubmit = async () => {
    if (!round) return;

    try {
      if (!submissions) {
        throw new Error("Mangler fixtures data");
      }

      await updateFixturesSubmissions(submissions);

      track("FIXTURES_SUBMIT_ATTEMPT", {
        success: true,
        round,
      });

      if (isWeb) {
        await displayConfirmationMessageWeb();
        return;
      }

      showToast({
        text: "Dit bud er blevet indberettet",
        status: "success",
      });

      await wait(500);

      reviewNudging();
    } catch (error) {
      track("FIXTURES_SUBMIT_ATTEMPT", {
        success: false,
        round,
      });

      showToast({
        text: "Der opstod en fejl ved indberetning af dit bud. Prøv igen.",
        status: "error",
      });

      log(error);
    }
  };

  return (
    <Screen
      variant="bare"
      keyboardShouldPersistTaps="always"
      bottomOffset={bottomOffset}
      refreshControl={<RefreshControl refreshing={false} onRefresh={handleRefresh} progressViewOffset={0} />}
      contentContainerStyle={styles.screen}
    >
      <FixturesLogo />
      <TextInput style={styles.input} inputMode="numeric" />
      <SelectRound />
      <NotificationsNudging />

      <StatsOverview roundIndex={roundIndex} userId={userId} animated={isSeasonActive} seasonId={seasonId} />

      {shouldDisplayCountdown && <Countdown round={round} />}

      <View style={styles.content}>
        {!!matchdays && matchdays.length > 0 && !fixtures.isLoading && !config.isLoading ? (
          <>
            <RNPressable style={StyleSheet.absoluteFillObject} onPress={handlePressOutside} />
            {matchdays.map(([slot, fixtures]) => (
              <View key={slot}>
                <View pointerEvents="none">
                  <Heading containerStyle={styles.heading} align="center">
                    {getWeekdayTitle(new Date(slot), fixtures.length)}
                  </Heading>
                </View>
                <View style={styles.container}>
                  {Array.isArray(fixtures) &&
                    fixtures.map((fixture) => (
                      <Fixture
                        key={fixture.id}
                        match={fixture}
                        userId={userId}
                        // allowInput
                      />
                    ))}
                </View>
              </View>
            ))}
            {roundIndex === 0 && (
              <>
                <Button variant="primary" onPress={handleSubmit}>
                  Afgiv bud
                </Button>
                {isWeb && (
                  <Text align="center" color="success">
                    {isConfirmationMessageVisible ? "Bud indberettet √" : ""}
                  </Text>
                )}
              </>
            )}
          </>
        ) : (
          <>{shouldDisplayLoading && <EmptyFixtures shouldDisplayInfo={roundIndex !== 0} />}</>
        )}
      </View>

      <SelectSeasonModal />
    </Screen>
  );
}

const styles = StyleSheet.create((theme) => ({
  screen: {
    userSelect: "none",
  },
  heading: {
    marginTop: 0,
    paddingHorizontal: theme.spacing.section.paddingHorizontal,
  },
  container: {
    marginBottom: theme.spacing.core[200],
  },
  content: {
    marginTop: theme.spacing.core[200],
    marginHorizontal: theme.spacing.page.horizontal,
  },
  input: {
    height: 0,
    opacity: 0,
  },
  headerRight: {
    marginRight: theme.spacing.page.horizontal,
    gap: 8,
  },
  image: {
    width: theme.dimension.page.width,
    height: theme.dimension.page.width,
  },
  explainer: {
    marginBottom: theme.spacing.core[150],
    maxWidth: "90%",
    alignSelf: "center",
  },
  round: {
    justifyContent: "space-around",
    marginBottom: theme.spacing.core[100],
  },
  roundIcon: ({ enabled }: { enabled: boolean }) => ({
    opacity: enabled ? 1 : 0.5,
  }),
}));
