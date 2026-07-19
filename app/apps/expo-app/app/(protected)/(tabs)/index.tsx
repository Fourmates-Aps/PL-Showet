import { useContent } from "@/api/content";
import { useFixturesLatestRound, useFixturesMatchdays } from "@/api/fixtures";
import { useProfile, useUserProfileId } from "@/api/profile";
import { Button } from "@/components/Button";
import { getEstimatedSize } from "@/components/content/getEstimatedSize";
import { keyExtractor } from "@/components/content/keyExtractor";
import { renderContent } from "@/components/content/renderContent";
import { Message } from "@/components/Message";
import { Screen } from "@/components/Screen";
import { Text } from "@/components/text/Text";
import { spacing } from "@/theme/spacing";
import { openStoreUrl } from "@/utils/openStoreUrl";
import { useConfig } from "@/utils/useConfig";
import { LegendList } from "@legendapp/list";
import Constants from "expo-constants";
import { useUpdates } from "expo-updates";
import throttle from "lodash.throttle";
import { useCallback, useEffect, useState } from "react";
import { Platform, View } from "react-native";
import { StyleSheet } from "react-native-unistyles";
import semver from "semver";

const REFRESH_INTERVAL = __DEV__ ? 1000 : 10000; /* 10 seconds, 1 for dev */

export default function HomeScreen() {
  const [progressViewOffset, setProgressViewOffset] = useState(0);
  const { data, isLoading, isFetching, refetch, error } = useContent();

  const userProfileId = useUserProfileId();
  const { data: latestRound } = useFixturesLatestRound();

  /* Prefetch */
  useProfile(userProfileId);
  useFixturesMatchdays({ roundNumber: latestRound?.number, seasonId: latestRound?.season_id, userId: userProfileId });

  // const isFocused = useIsFocused();
  // const { animatedHeightStyle, updateFixturesLength, bufferHeight, shouldDisplayFixtures } = useFixtures();

  // const scroll = () => {
  // const scrollResponder = ref.current?.getScrollResponder();
  // };

  useEffect(() => {
    /* Fixes a bug in legendlist where the progress view offset is not set correctly */
    setTimeout(() => {
      setProgressViewOffset(spacing.page.insets.top + spacing.page.top);
    }, 3000);
  }, []);

  const handleRefresh = () => {
    refetch();
  };

  const throttledRefresh = useCallback(throttle(handleRefresh, REFRESH_INTERVAL), [REFRESH_INTERVAL]);

  return (
    <Screen variant="bare" scrollEnabled={false}>
      {/* {shouldDisplayFixtures && (
          <BackgroundHighlight height={242}>
            <MatchdayOverview updateOffset={updateFixturesLength} />
          </BackgroundHighlight>
        )} */}
      {/* <Animated.View style={[styles.listContainer, animatedHeightStyle]}> */}

      {!isLoading && (error || !data) && (
        <View style={styles.errorScreen}>
          <Text align="center" variant="body">
            Kunne ikke hente indhold
          </Text>

          <Button onPress={handleRefresh} loading={isFetching}>
            Prøv igen
          </Button>
        </View>
      )}

      {data && (
        <View style={styles.listContainer}>
          <View style={styles.background} />
          <LegendList
            getEstimatedItemSize={getEstimatedSize}
            data={data}
            keyExtractor={keyExtractor}
            renderItem={renderContent}
            // @ts-expect-error - LegendList doesn't expose showsVerticalScrollIndicator type
            showsVerticalScrollIndicator={false}
            recycleItems
            ItemSeparatorComponent={ItemSeparatorComponent}
            ListHeaderComponent={ListHeaderComponent}
            ListFooterComponent={ListFooterComponent}
            ListFooterComponentStyle={styles.footer}
            ListHeaderComponentStyle={styles.header}
            onRefresh={throttledRefresh}
            refreshing={isFetching}
            progressViewOffset={progressViewOffset}
            drawDistance={1000}
          />
        </View>
      )}
      {/* </Animated.View> */}
      {/* {shouldDisplayFixtures && <View style={{ height: bufferHeight }} />} */}
    </Screen>
  );
}

const ListHeaderComponent = () => {
  const { isUpdatePending } = useUpdates();
  const { minimumRecommendedVersion } = useConfig();

  if (isUpdatePending) {
    return (
      <Message
        status="info"
        title="Opdatering tilgængelig"
        iconProps={{ name: "Refresh" }}
        // buttonProps={{ onPress: handlePress, children: isUpdatePending ? "Genstart" : "Opdater" }}
      >
        {"En nyere version af PL Showet er tilgængelig. Genstart appen for at opdatere."}
      </Message>
    );
  }

  const version = Constants.expoConfig?.version ?? "0.0.0";
  const shouldDisplayUpdate = minimumRecommendedVersion && semver.gt(minimumRecommendedVersion, version);

  if (shouldDisplayUpdate) {
    return (
      <Message
        status="info"
        buttonProps={{ onPress: openStoreUrl, children: `Hent i ${Platform.select({ ios: "App Store", default: "Play Store" })}` }}
      >
        Anbefalet opdatering tilgængelig
      </Message>
    );
  }

  return null;
};

const ListFooterComponent = () => <View />;

const ItemSeparatorComponent = () => <View style={styles.separator} />;

const headerOverflowHeight = 500;

const styles = StyleSheet.create((theme) => ({
  background: {
    // height: headerOverflowHeight,
    backgroundColor: theme.color.background.primary,
    // marginTop: -headerOverflowHeight + theme.spacing.page.insets.top + theme.spacing.page.top,
    height: headerOverflowHeight,
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
  },
  listContainer: {
    backgroundColor: theme.color.background.primary,
    marginTop: 0,
    // paddingTop: theme.spacing.page.insets.top,
    // paddingTop: headerOverflowHeight + theme.spacing.page.insets.top + theme.spacing.page.top,
    gap: theme.spacing.section.separator,
  },
  header: {
    paddingTop: theme.spacing.page.insets.top + theme.spacing.core[100],
  },
  footer: {
    height: theme.spacing.core[400],
  },
  separator: {
    height: theme.spacing.section.separator,
  },
  errorScreen: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },
}));
