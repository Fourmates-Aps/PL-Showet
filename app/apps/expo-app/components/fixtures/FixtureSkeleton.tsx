import { View } from "react-native";
import { StyleSheet } from "react-native-unistyles";
import { InfoContainer } from "./Info";
import { ScoreBackground } from "./ScoreBackground";
import { Location } from "@/api/fixtures";
import { Text } from "../text/Text";
import { PANEL, WELL } from "./palette";

interface FixtureSkeletonProps {
  shouldDisplayInfo?: boolean;
}

export const FixtureSkeleton = ({ shouldDisplayInfo = true }: FixtureSkeletonProps) => {
  return (
    <View style={styles.container}>
      <View style={styles.row}>
        <Team location={Location.HOME} />
        <Team location={Location.AWAY} />
      </View>
      {shouldDisplayInfo && (
        <InfoContainer style={styles.infoContainer}>
          <Text variant="black" style={styles.info}>
            Loading info..
          </Text>
        </InfoContainer>
      )}
    </View>
  );
};

export const EmptyFixtures = ({ shouldDisplayInfo }: FixtureSkeletonProps) => {
  return (
    <View>
      <View style={styles.skeletonHeading} />

      <FixtureSkeleton shouldDisplayInfo={shouldDisplayInfo} />
      <FixtureSkeleton shouldDisplayInfo={shouldDisplayInfo} />
      <FixtureSkeleton shouldDisplayInfo={shouldDisplayInfo} />
      <FixtureSkeleton shouldDisplayInfo={shouldDisplayInfo} />
      <FixtureSkeleton shouldDisplayInfo={shouldDisplayInfo} />
    </View>
  );
};

const Team = ({ location }: { location: Location }) => {
  return (
    <View style={styles.team}>
      <View style={[styles.teamFill, location === Location.HOME && styles.teamFillHome]}>
        <ScoreBackground shortName="CRY" location={location} />
      </View>
    </View>
  );
};

const styles = StyleSheet.create((theme) => ({
  container: {
    marginBottom: theme.dimension.fixtures.marginBottom,
    flex: 1,
    alignItems: "center",

    _web: {
      flex: "auto",
    },
  },
  row: {
    flexDirection: "row",
    borderRadius: theme.dimension.borderRadius.small,
    overflow: "hidden",
    width: "100%",
    height: theme.dimension.fixtures.height,
  },
  team: {
    flex: 1,
  },
  teamFill: {
    flex: 1,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    backgroundColor: PANEL,
  },
  teamFillHome: {
    flexDirection: "row-reverse",
  },
  infoContainer: {
    backgroundColor: WELL,
  },
  info: {
    visibility: "hidden",
    opacity: 0,
  },
  skeletonHeading: {
    marginBottom: theme.spacing.typography.headingMarginBottom,
    width: 190,
    height: theme.font.size[6] * theme.font.lineHeight.text,
    alignSelf: "center",
    backgroundColor: WELL,
    borderRadius: theme.dimension.borderRadius.small,
  },
}));
