import { ClubName, clubs } from "@/types/club";
import { FixturesLeagueMember } from "@/types/Fixtures";
import { TouchableOpacity, View } from "react-native";
import { StyleSheet } from "react-native-unistyles";
import { Avatar } from "../../Avatar";
import { Text } from "../../text/Text";
import { LeaderboardRow } from "./LeaderboardRow";
import { core } from "@/theme/color/core";
import { Icon } from "@/components/icon/Icon";
import { router } from "expo-router";

export type RenderLeaderboardRowProps = {
  item: FixturesLeagueMember & { isPlaceholder?: boolean };
  /* Identified by user rather than by rank: before any match is played every
     member is rank 1 on 0 points, so a rank test crowns everyone or no one.
     Undefined means "do not mark it", which is how the global leaderboard opts
     out of both. */
  leaderUserId?: string;
  lastPlaceUserId?: string;
  defendingChampion?: string;
};

export const LeaderboardProfile = ({ item, leaderUserId, lastPlaceUserId, defendingChampion }: RenderLeaderboardRowProps) => {
  const { profile, points, rank, isPlaceholder } = item;
  const { public_name, fan_of } = profile ?? {};
  const club = clubs?.[fan_of as ClubName];
  const isLastPlace = !!lastPlaceUserId && item.user_id === lastPlaceUserId;
  const isLeader = !!leaderUserId && item.user_id === leaderUserId;
  const isDefendingChampion = defendingChampion && profile?.id === defendingChampion;

  return (
    <LeaderboardRow style={styles.row}>
      <View style={styles.rankColumn}>
        {isLeader ? (
          <View style={styles.leaderIcon} accessibilityLabel="Førsteplads">
            <Icon name="Crown" size="s" color="onSecondaryButton" />
          </View>
        ) : !isLastPlace ? (
          <Text variant="fixture" align="right" style={styles.rank(rank)}>
            {rank}
          </Text>
        ) : (
          <View style={styles.lastPlaceIcon} accessibilityLabel="Sidste plads">
            <Icon name="Skull" size="s" color="lastPlace" />
          </View>
        )}
      </View>
      <Avatar size="l" loading={isPlaceholder} profile={profile} />
      <View style={styles.info}>
        <Text numberOfLines={1} variant="bold" loading={isPlaceholder} skeletonProps={{ width: "medium" }}>
          {public_name}
        </Text>
        {club && <Text numberOfLines={1}>{club.name}</Text>}
        {isPlaceholder && club && (
          <Text numberOfLines={1} loading={true} skeletonProps={{ width: "small" }}>
            {club.name}
          </Text>
        )}
      </View>
      {isDefendingChampion && <Icon name="Trophy" size="xs" color="primary" />}
      <Text variant="fixture" size={7} align="right" style={styles.pointsColumn}>
        {points}
      </Text>
    </LeaderboardRow>
  );
};

export const PressableLeaderboardProfile = ({ item, leaderUserId, lastPlaceUserId, defendingChampion }: RenderLeaderboardRowProps) => {
  const { profile } = item;

  const handlePress = () => router.push(`/profile/${profile?.id}`);

  return (
    <TouchableOpacity onPress={handlePress} activeOpacity={0.6}>
      <LeaderboardProfile item={item} leaderUserId={leaderUserId} lastPlaceUserId={lastPlaceUserId} defendingChampion={defendingChampion} />
    </TouchableOpacity>
  );
};

export const styles = StyleSheet.create((theme) => ({
  row: {
    height: theme.dimension.fixtures.leaderboardRowHeight,
    marginVertical: theme.dimension.fixtures.leaderboardRowMarginVertical,
  },
  info: {
    flex: 1,
    gap: theme.spacing.core["25"],
  },
  rankColumn: {
    width: theme.dimension.fixtures.leaderboardRankColumnWidth,
    alignItems: "flex-end",
  },
  pointsColumn: {
    width: theme.dimension.fixtures.leaderboardPointsColumnWidth,
    alignItems: "flex-end",
  },
  title: {
    marginBottom: theme.spacing.core["50"],
  },
  password: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: theme.spacing.core["25"],
    opacity: 0.8,
  },
  footer: {
    marginBottom: theme.spacing.core["200"],
  },
  rank: (rank: number | null) => {
    const isTop3 = rank && rank <= 3;
    const isOver1000 = rank && rank >= 1000;
    const size = isOver1000 ? 3 : 5;
    const width = theme.font.size[5] * 1.75;

    return {
      fontSize: theme.font.size[size],
      lineHeight: width,
      width,
      textAlign: "center",
      ...(isTop3 && {
        borderRadius: theme.dimension.borderRadius.round,
      }),
      ...(rank === 1 && {
        backgroundColor: core["gold-500"],
        color: core["gold-800"],
      }),
      ...(rank === 2 && {
        backgroundColor: core["neutral-500"],
        color: core["neutral-700"],
      }),
      ...(rank === 3 && {
        backgroundColor: core["orange-500"],
        color: core["orange-800"],
      }),
      ...(isOver1000 && {
        width: "auto",
      }),
    };
  },
  leaderIcon: {
    width: theme.font.size[5] * 1.75,
    height: theme.font.size[5] * 1.75,
    backgroundColor: core["gold-500"],
    borderRadius: theme.dimension.borderRadius.round,
    alignItems: "center",
    justifyContent: "center",
  },
  lastPlaceIcon: {
    width: theme.font.size[5] * 1.75,
    height: theme.font.size[5] * 1.75,
    backgroundColor: core["neutral-500"],
    borderRadius: theme.dimension.borderRadius.round,
    alignItems: "center",
    justifyContent: "center",
  },
}));
