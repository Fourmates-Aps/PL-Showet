import { useProfile } from "@/api/profile";
import { Avatar } from "@/components/Avatar";
import { Row } from "@/components/Row";
import { Text } from "@/components/text/Text";
import { getClub } from "@/utils/getClub";
import { isAndroid } from "@/utils/isIOS";
import { Link } from "expo-router";
import { View } from "react-native";
import { StyleSheet } from "react-native-unistyles";
import { HorizontalSeparator } from "../HorizontalSeparator";
import { TextProps } from "../text/types";
import { FollowButton } from "./FollowButton";

export interface ProfileHeaderProps {
  id: string | null;
  isAccountRoute?: boolean;
  children?: React.ReactNode;
}

export function ProfileHeader({ id, isAccountRoute, children }: ProfileHeaderProps) {
  const { data, isLoading } = useProfile(id);

  const heroTextProps: TextProps = {
    align: "center",
    loading: isLoading,
    numberOfLines: 1,
  };

  const shouldDisplayFanOf = !!data?.fan_of;
  const fanOf = data?.fan_of ? getClub(data.fan_of).longName : "";
  const fanSince = data?.fan_of && data?.fan_since ? `-fan siden ${data.fan_since}` : "-fan";

  const following = data?.following ?? 0;
  const followers = data?.followers ?? 0;

  return (
    <View style={styles.container(isAccountRoute)}>
      <View style={styles.overflowBackground} />

      {!!children && <Row style={styles.topBar}>{children}</Row>}

      <Avatar size="xxl" style={styles.avatar} loading={isLoading} skeletonProps={{ color: "primary" }} profile={data} />

      <Text variant="h3" {...heroTextProps} skeletonProps={{ color: "secondary" }}>
        {data?.public_name}
      </Text>

      <Text {...heroTextProps} skeletonProps={{ color: "secondary", width: "large" }}>
        {shouldDisplayFanOf ? fanOf + fanSince : ""}
      </Text>

      <Row style={styles.followersContainer}>
        <Link push href={isAccountRoute ? `/account/followers` : `/profile/${id}/followers`} style={styles.followers}>
          <Text align="right">Følgere</Text>

          {<Text variant="bold">{" " + followers}</Text>}
        </Link>
        <HorizontalSeparator />
        <Link push href={isAccountRoute ? `/account/following` : `/profile/${id}/following`} style={styles.following}>
          <Text>Følger</Text>

          {<Text variant="bold">{" " + following}</Text>}
        </Link>
      </Row>

      {!isAccountRoute && <FollowButton style={styles.followButton} profile={data} />}
    </View>
  );
}

/* This header is only reached from `/account`, which has no page on the website
   (the site redirects `/account` to its home). It follows the site's palette
   rather than the app's older purple one, so the profile sits on the same ground
   as every other screen. */
const PANEL = "#1C1625";

const styles = StyleSheet.create((theme) => ({
  container: (isAccountRoute: boolean | undefined) => ({
    paddingTop: !isAccountRoute ? theme.spacing.core[200] : 0,
    paddingBottom: theme.spacing.core[200],
    backgroundColor: PANEL,
    borderBottomWidth: 1,
    borderBottomColor: "rgba(255,255,255,0.08)",
    boxSizing: "content-box",
    paddingHorizontal: theme.spacing.page.horizontal,
    alignItems: "center",
    minHeight: 212,
    // flexDirection: "row",
  }),
  info: {
    marginTop: theme.spacing.core[100],
  },
  avatar: {
    marginBottom: theme.spacing.core[100],
  },
  followersContainer: {
    marginTop: theme.spacing.core[100],
  },
  overflowBackground: {
    position: "absolute",
    height: 1000,
    top: -1000,
    left: 0,
    right: 0,
    backgroundColor: PANEL,
  },
  /* Prevent text wrapping on android */
  followers: {
    flex: isAndroid ? 1 : undefined,
    textAlign: isAndroid ? "right" : undefined,
  },
  following: {
    flex: isAndroid ? 1 : undefined,
  },
  icon: {
    flexDirection: "row",
    alignItems: "center",

    _web: {
      marginRight: theme.spacing.page.horizontal,
    },
  },
  followButton: {
    marginTop: theme.spacing.core[100],
  },
  topBar: {
    width: "100%",
    justifyContent: "flex-end",
    marginTop: -theme.spacing.core[100],
  },
}));
