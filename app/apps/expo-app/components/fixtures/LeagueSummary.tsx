import { Text } from "@/components/text/Text";
import { FixturesLeague } from "@/types/Fixtures";
import { StyleSheet } from "react-native-unistyles";
import { Pressable } from "../Pressable";
import { AvatarList } from "../profile/AvatarList";
import { useMemo } from "react";
import { View } from "react-native";
import { useUserProfileId } from "@/api/profile";
import { router } from "expo-router";
import { Row } from "../Row";
import { Gradient } from "../Gradient";

export function LeagueSummary({ name, members = [], id }: FixturesLeague) {
  const userProfileId = useUserProfileId();

  const avatars = useMemo(() => members.map((member) => member.profile).filter((profile) => profile !== null), [members]);
  const userProfile = useMemo(() => members.find((member) => member.user_id === userProfileId), [members, userProfileId]);

  const handlePress = () => {
    router.push(`/fixtures/league/${id}`);
  };

  return (
    <Pressable style={styles.container} onPress={handlePress} scale={0.97}>
      <View style={styles.content}>
        <Text variant="h2" numberOfLines={1} ellipsizeMode="tail" style={styles.title}>
          {name}
        </Text>
        <AvatarList profiles={avatars} />
      </View>

      {!!userProfile && (
        <View style={styles.info}>
          <Gradient.Elevated style={styles.gradient} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} />
          <Row style={styles.rank}>
            <Text variant="bold" size={9} style={styles.hashtag}>
              #
            </Text>
            <Text variant="display" size={10} style={styles.position}>
              {userProfile?.rank}
            </Text>
          </Row>
          <Text variant="bold" size={4} color="tertiary" align="center" style={styles.total}>
            ud af {members.length}
          </Text>
        </View>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create((theme) => ({
  container: {
    width: "100%",
    height: theme.dimension.core[800],
    backgroundColor: theme.color.background.elevated,
    borderRadius: theme.dimension.borderRadius.medium,
    marginBottom: theme.spacing.core[100],
    paddingLeft: theme.spacing.core[125],
    paddingRight: 0,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    overflow: "hidden",
  },
  title: {
    marginBottom: theme.spacing.core[50],
    fontSize: {
      xxxs: theme.font.size[5],
      xxs: theme.font.size[6],
      xs: theme.font.size[7],
    },
  },
  content: {
    flexShrink: 1,
  },
  info: {
    flexDirection: "column",
    alignItems: "flex-end",
    justifyContent: "center",
    gap: theme.spacing.core[25],
    backgroundColor: theme.color.background.elevated,
    paddingRight: theme.spacing.core[125],
    height: theme.dimension.core[800],
    zIndex: 10,

    display: {
      xxxs: "none",
      xxs: "flex",
    },
  },
  rank: {
    alignItems: "flex-end",
    marginTop: -theme.spacing.core[50],
  },
  position: {
    lineHeight: theme.font.size[10] * 1.2,
    marginTop: theme.spacing.core[75],
    marginLeft: theme.spacing.core[25],
    marginRight: -theme.spacing.core[25],
  },
  hashtag: {
    // top: -theme.spacing.core[25],
  },
  total: {
    marginBottom: 0,
  },
  gradient: {
    position: "absolute",
    top: 0,
    left: -theme.dimension.core[300],
    width: theme.dimension.core[300],
    bottom: 0,
  },
}));
