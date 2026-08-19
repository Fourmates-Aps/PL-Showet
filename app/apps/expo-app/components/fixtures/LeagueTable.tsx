import { UseFixturesLeaderboardResult } from "@/api/fixtures";
import { useUserProfile } from "@/api/profile";
import { Pressable } from "@/components/Pressable";
import { dimension } from "@/theme/dimension";
import { avatar } from "@/theme/dimension/avatar";
import { spacing } from "@/theme/spacing";
import { FixturesLeague, FixturesLeagueData } from "@/types/Fixtures";
import { LegendList, LegendListProps } from "@legendapp/list";
import { useMemo, useReducer } from "react";
import { StyleProp, View, ViewStyle } from "react-native";
import { StyleSheet } from "react-native-unistyles";
import { BottomOverlay } from "../BottomOverlay";
import { Content } from "../Content";
import { Gradient } from "../Gradient";
import { Icon } from "../icon/Icon";
import { RadioGroup } from "../radioGroup/RadioGroup";
import { RadioGroupElement, RadioGroupVariant } from "../radioGroup/types";
import { Text } from "../text/Text";
import { LeaderboardHeader } from "./leaderboard/LeaderboardHeader";
import { LeaderboardProfile, PressableLeaderboardProfile, RenderLeaderboardRowProps } from "./leaderboard/LeaderboardProfile";
import { LeaderboardEmpty } from "./leaderboard/LeaderboardEmpty";

export type LeaderboardType = "overall" | "round";

type LeagueTableProps = Partial<FixturesLeagueData> &
  Partial<Pick<FixturesLeague, "host" | "password" | "id" | "defending_champion">> &
  Partial<Pick<UseFixturesLeaderboardResult, "isFetching" | "fetchNextPage">> &
  Partial<Pick<LegendListProps, "onRefresh">> & {
    style?: StyleProp<ViewStyle>;
    containerStyle?: StyleProp<ViewStyle>;
    rank?: number | null;
    points?: number | null;
    type: LeaderboardType;
    shouldDisplayRadioGroup?: boolean;
    shouldDisplayLastPlaceIcon: boolean;
    /** Crown the leader. Paired with shouldDisplayLastPlaceIcon: both mark the
        ends of a friend league, and neither belongs on the global leaderboard. */
    shouldDisplayLeaderIcon?: boolean;
    members?: FixturesLeague["members"];
    onRadioGroupSelect: (value: LeaderboardType) => void;
    /**
     * Host-only member removal. When omitted (every native screen, and any
     * non-host viewer) no remove control renders at all, so the table looks
     * exactly as it always has.
     */
    onRemoveMember?: (member: NonNullable<FixturesLeague["members"]>[number]) => void;
  };

const radioGroupItems: RadioGroupElement<LeaderboardType, RadioGroupVariant.Segmented>[] = [
  { value: "overall", title: "Samlet" },
  { value: "round", title: "Runde" },
];

export const LeagueTable = ({
  members: data,
  password,
  fetchNextPage,
  isFetching,
  rank,
  points,
  type,
  shouldDisplayRadioGroup = true,
  shouldDisplayLastPlaceIcon,
  shouldDisplayLeaderIcon,
  onRefresh,
  onRadioGroupSelect,
  defending_champion: defendingChampion,
  host,
  onRemoveMember,
}: LeagueTableProps) => {
  const { data: profile } = useUserProfile();
  const [isPasswordVisible, togglePasswordVisible] = useReducer((state) => !state, false);
  /* Top and bottom row identified by user id, not by rank: in a new league
     everyone is rank 1 on 0 points. The skull needs at least two members —
     in a one-person league the same row would be both first and last. */
  const leaderUserId = useMemo(() => (shouldDisplayLeaderIcon ? (data?.[0]?.user_id ?? undefined) : undefined), [data, shouldDisplayLeaderIcon]);
  const lastPlaceUserId = useMemo(
    () => (shouldDisplayLastPlaceIcon && data && data.length > 1 ? (data.at(-1)?.user_id ?? undefined) : undefined),
    [data, shouldDisplayLastPlaceIcon],
  );
  const shouldDisplayEmpty = !isFetching && data && data?.length === 0;

  const userProfileItem: RenderLeaderboardRowProps["item"] | null = useMemo(() => {
    if (!rank || !points || !profile) return null;

    return {
      profile,
      points,
      rank,
      isPlaceholder: false,
      user_id: profile?.id ?? null,
    };
  }, [profile, rank, points]);

  const estimatedItemSize = dimension.fixtures.leaderboardRowHeight + dimension.fixtures.leaderboardRowMarginVertical * 2;
  const estimatedListSize = {
    width: Math.min(dimension.page.width, dimension.page.maxWidth),
    height: estimatedItemSize * 100,
  };

  const handleOnEndReached = () => {
    if (isFetching || !fetchNextPage) return;

    fetchNextPage();
  };

  return (
    <>
      <Content style={styles.content}>
        {shouldDisplayRadioGroup && (
          <RadioGroup
            items={radioGroupItems}
            value={type}
            variant={RadioGroupVariant.Segmented}
            onSelect={onRadioGroupSelect}
            containerStyle={styles.radioGroup}
          />
        )}

        {!!password && (
          <Pressable onPress={togglePasswordVisible} style={styles.password} scale={0.9}>
            <Text size={4} align="center">
              {isPasswordVisible ? password : "Vis kode"}
            </Text>
            <Icon variant="outline" name={isPasswordVisible ? "EyeOff" : "Eye"} size="xxs" />
          </Pressable>
        )}
        <Gradient.BottomOverlay start={{ x: 0, y: 1 }} end={{ x: 0, y: 0 }} style={styles.topOverlay} />
      </Content>

      {!shouldDisplayEmpty ? (
        <LegendList
          data={data ?? []}
          initialScrollOffset={0}
          // @ts-expect-error - LegendList doesn't expose showsVerticalScrollIndicator type
          showsVerticalScrollIndicator={false}
          recycleItems={true}
          keyExtractor={(item) => `${type}-${item.user_id!}`}
          estimatedItemSize={estimatedItemSize}
          estimatedListSize={estimatedListSize}
          ListHeaderComponent={<LeaderboardHeader />}
          ListFooterComponent={<View style={styles.footer} />}
          renderItem={({ item }) => {
            // The host's own row never gets a remove control — removing yourself
            // is leave/delete, and the server rejects it anyway.
            const canRemove = !!onRemoveMember && !!item.user_id && item.user_id !== host;

            if (!canRemove) {
              return (
                <PressableLeaderboardProfile
                  item={item}
                  leaderUserId={leaderUserId}
                  lastPlaceUserId={lastPlaceUserId}
                  defendingChampion={defendingChampion}
                />
              );
            }

            return (
              <View style={styles.removableRow}>
                <View style={styles.removableRowProfile}>
                  <PressableLeaderboardProfile
                    item={item}
                    leaderUserId={leaderUserId}
                    lastPlaceUserId={lastPlaceUserId}
                    defendingChampion={defendingChampion}
                  />
                </View>
                <Pressable
                  style={styles.removeButton}
                  onPress={() => onRemoveMember?.(item)}
                  accessibilityRole="button"
                  accessibilityLabel={`Fjern ${item.profile?.public_name ?? "medlem"} fra ligaen`}
                >
                  <Text variant="bold" color="primary">
                    Fjern
                  </Text>
                </Pressable>
              </View>
            );
          }}
          onEndReached={handleOnEndReached}
          onEndReachedThreshold={0.5}
          onRefresh={onRefresh}
        />
      ) : (
        <LeaderboardEmpty />
      )}

      {!!userProfileItem && data && data?.length > 0 && (
        <BottomOverlay style={styles.bottomOverlay}>
          <View style={styles.userProfileRow}>
            <LeaderboardProfile item={userProfileItem} />
          </View>
        </BottomOverlay>
      )}
    </>
  );
};

export const styles = StyleSheet.create((theme) => ({
  content: {
    paddingTop: 0,
  },
  // Host-only member removal. Only rendered when onRemoveMember is passed,
  // so these are inert for every existing caller.
  removableRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: theme.spacing.core["100"],
  },
  removableRowProfile: {
    flex: 1,
  },
  removeButton: {
    paddingHorizontal: theme.spacing.core["100"],
    paddingVertical: theme.spacing.core["50"],
    borderRadius: theme.dimension.borderRadius.small,
    backgroundColor: theme.color.background.attention,
  },
  row: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    flex: 1,
    gap: theme.spacing.core["100"],
  },
  bodyRow: {
    height: avatar.l,
    marginVertical: theme.spacing.core["50"],
  },
  info: {
    flex: 1,
    gap: theme.spacing.core["25"],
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
    marginTop: theme.spacing.core["50"],
  },
  footer: {
    marginBottom: theme.spacing.core["200"],
  },
  radioGroup: {
    marginBottom: spacing.core[50],

    _web: {
      marginBottom: spacing.core[100],
    },
  },
  bottomOverlay: {
    paddingBottom: dimension.core[100],
    paddingHorizontal: 0,
  },
  userProfileRow: {
    height: dimension.fixtures.leaderboardRowHeight,
  },
  topOverlay: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: -dimension.core[200],
    height: dimension.core[200],
    zIndex: 999,
  },
}));
