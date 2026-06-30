import { Text } from "@/components/text/Text";
import { avatar } from "@/theme/dimension/avatar";
import { spacing } from "@/theme/spacing";
import { Follower } from "@/types/Profile";
import { ClubName, clubs } from "@/types/club";
import { LegendList } from "@legendapp/list";
import { router } from "expo-router";
import { StyleProp, TouchableOpacity, View, ViewStyle } from "react-native";
import { StyleSheet } from "react-native-unistyles";
import { Avatar } from "../Avatar";
import { Row } from "../Row";
import { FollowButton } from "./FollowButton";
import { dimension } from "@/theme/dimension";

interface AvatarListProps {
  style?: StyleProp<ViewStyle>;
  data?: Follower[];
  loading?: boolean;
  expectedNumberOfItems?: number;
}

export const ProfilesList = ({ data, expectedNumberOfItems = 5, loading: isLoading = false }: AvatarListProps) => {
  const shouldDisplayList = !!data && !isLoading;

  const list = shouldDisplayList ? data : getPlaceholderList(expectedNumberOfItems);

  const estimatedItemSize = avatar.l + spacing.core["50"] * 2;
  const estimatedListSize = {
    width: Math.min(dimension.page.width, dimension.page.maxWidth),
    height: estimatedItemSize * expectedNumberOfItems,
  };

  if (!isLoading && !data) {
    return (
      <View>
        <Text align="center">Kunne ikke hente data</Text>
      </View>
    );
  }

  return (
    <View style={styles.screen}>
      <LegendList
        data={list}
        initialScrollOffset={0}
        recycleItems={true}
        keyExtractor={(item) => item.profile?.id ?? ""}
        estimatedItemSize={estimatedItemSize}
        estimatedListSize={estimatedListSize}
        renderItem={({ item }) => {
          const { profile } = item;
          const { id, public_name, fan_of } = profile;
          return (
            <Row key={id} style={styles.row}>
              <TouchableOpacity style={styles.item} onPress={() => router.push(`/profile/${id}`)} activeOpacity={0.6}>
                <Avatar size="l" loading={isLoading} profile={profile} />
                <View style={styles.info}>
                  <Text numberOfLines={1} variant="bold" loading={isLoading} skeletonProps={{ width: "medium" }}>
                    {public_name}
                  </Text>
                  {fan_of && <Text numberOfLines={1}>{clubs[fan_of as ClubName].longName}</Text>}
                  {isLoading && (
                    <Text numberOfLines={1} loading={true} skeletonProps={{ width: "small" }}>
                      Loading..
                    </Text>
                  )}
                </View>
              </TouchableOpacity>
              {!!profile && <FollowButton profile={profile} />}
            </Row>
          );
        }}
      />
    </View>
  );
};

const getPlaceholderList = (expectedNumberOfItems = 5): Follower[] =>
  Array.from({ length: expectedNumberOfItems }, (_, index) => ({
    created_at: null,
    follower_id: "",
    following_id: "",
    profile: {
      id: `key-${index}`,
      created_at: null,
      avatar_url: null,
      birth_year: null,
      legacy_uid: null,
      migrated: false,
      email: null,
      fan_of: null,
      fan_since: null,
      followers: 0,
      following: 0,
      full_name: "Loading",
      is_member: false,
      is_legacy_member: false,
      updated_at: null,
      username: "Loading",
      public_name: "Loading",
    },
  }));

const styles = StyleSheet.create((theme) => ({
  screen: {
    paddingHorizontal: theme.spacing.page.horizontal,
    flex: 1,
  },
  container: {
    marginTop: theme.spacing.core["50"],
    paddingBottom: 0,
  },
  row: {
    alignItems: "center",
    justifyContent: "space-between",
    marginVertical: theme.spacing.core["50"],
  },
  item: {
    flexDirection: "row",
    alignItems: "center",
    flex: 1,
    height: avatar.l,
  },
  info: {
    marginLeft: theme.spacing.core["100"],
    flex: 1,
    gap: theme.spacing.core["25"],
  },
  iconContainer: {},
}));
