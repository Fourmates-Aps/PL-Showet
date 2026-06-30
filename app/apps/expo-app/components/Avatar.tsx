import { icon, IconSize } from "@/theme/dimension/icon";
import { Profile } from "@/types/Profile";
import { getClub } from "@/utils/getClub";
import { getInitials } from "@/utils/getInitials";
import { ImageStyle } from "expo-image";
import { StyleProp, View } from "react-native";
import { StyleSheet } from "react-native-unistyles";
import { Background } from "./fixtures/Background";
import { MembersIcon } from "./MembersIcon";
import { Skeleton, SkeletonColor, SkeletonProps } from "./Skeleton";
import { Text } from "./text/Text";
import { Image } from "./Image";
import { FontSize } from "@/theme/font/size";
import { isMember } from "@/utils/isMember";

export type AvatarProfile = Pick<Profile, "id" | "public_name" | "avatar_url" | "fan_of" | "is_legacy_member" | "is_member">;

export interface AvatarProps {
  style?: StyleProp<ImageStyle>;
  size?: IconSize;
  loading?: boolean;
  skeletonProps?: SkeletonProps;
  profile?: AvatarProfile | null;
  shouldDisplayMembersIcon?: boolean;
}

const mapSizeToMembersIconSize = (size: IconSize): IconSize => {
  if (size === "xxl") return "xs";
  if (size === "xl") return "xs";
  return "xxs";
};

const mapSizeToFontSize = (size: IconSize): FontSize => {
  if (size === "xxxl") return 15;
  if (size === "xxl") return 10;
  if (size === "xl") return 9;
  if (size === "l") return 7;
  if (size === "m") return 6;
  return 8;
};

export const Avatar = ({
  style,
  size = "m",
  loading: isLoading = false,
  skeletonProps,
  profile,
  shouldDisplayMembersIcon = true,
}: AvatarProps) => {
  const container = { width: icon[size], height: icon[size] };
  const isMembersIconVisible = shouldDisplayMembersIcon && isMember(profile);

  if (isLoading) {
    return (
      <Skeleton {...skeletonProps}>
        <View style={[container, styles.skeleton(skeletonProps?.color ?? "primary"), style]} />
      </Skeleton>
    );
  }

  if (!profile || !profile.public_name) {
    return <View style={[container, style]} />;
  }

  const initials = getInitials(profile.public_name);
  const club = getClub(profile.fan_of);

  return (
    <View style={[container, style]}>
      {profile.avatar_url ? (
        <Image source={profile.avatar_url} contentFit="cover" style={[container, styles.content]} />
      ) : (
        <Background shortName={profile.fan_of} style={[container, styles.content]} start={{ x: 0, y: 1 }} end={{ x: 0, y: 0 }}>
          <Text
            align="center"
            size={mapSizeToFontSize(size)}
            variant="fixture"
            style={[container, { lineHeight: icon[size], color: club?.colors.foreground }]}
          >
            {initials}
          </Text>
        </Background>
      )}

      {isMembersIconVisible && <MembersIcon size={mapSizeToMembersIconSize(size)} style={styles.membersIcon} />}
    </View>
  );
};

const styles = StyleSheet.create((theme) => ({
  content: {
    justifyContent: "center",
    borderRadius: theme.dimension.borderRadius.round,
    backgroundColor: theme.color.background.skeletonPrimaryBackground,
    overflow: "hidden",
  },
  // background: {
  //   transform: [{ rotate: "90deg" }],
  // },
  skeleton: (color: SkeletonColor) => ({
    backgroundColor: color === "primary" ? theme.color.background.skeletonPrimaryBackground : theme.color.background.skeletonSecondaryBackground,
    borderRadius: theme.dimension.borderRadius.round,
  }),
  membersIcon: {
    position: "absolute",
    top: 0,
    right: 0,
  },
  initials: {
    // fontSize: theme.fontSize.body,
    // fontWeight: theme.fontWeight.bold,
  },
}));
