import { useFollowing, useFollowProfile, useUnfollowProfile } from "@/api/profile";
import { useUserProfile } from "@/api/profile";
import { Text } from "@/components/text/Text";
import { Profile } from "@/types/Profile";
import { StyleProp, ViewStyle } from "react-native";
import { StyleSheet } from "react-native-unistyles";
import { Icon } from "../icon/Icon";
import { Pressable } from "../Pressable";
import { spacing } from "@/theme/spacing";
import { isWeb } from "@/utils/isIOS";

interface FollowButtonProps {
  style?: StyleProp<ViewStyle>;
  profile: Profile | undefined;
}

export const FollowButton = ({ style, profile }: FollowButtonProps) => {
  const { data: user } = useUserProfile();
  const { data: following } = useFollowing(user?.id);

  const followProfile = useFollowProfile(profile);
  const unfollowProfile = useUnfollowProfile(profile);

  // const [followProfile, { isLoading: isFollowLoading }] = useFollowProfileMutation();
  // const [unfollowProfile, { isLoading: isUnfollowLoading }] = useUnfollowProfileMutation();

  const isOwnProfile = profile?.id === user?.id;

  if (!user || isOwnProfile) return null;

  const isLoading = followProfile.isPending || unfollowProfile.isPending;
  const isFollowing = !!profile && !!following && following.some((following) => following?.profile?.id === profile.id);

  const handlePress = () => {
    if (isLoading || !profile) return;
    if (isFollowing) unfollowProfile.mutateAsync();
    else followProfile.mutateAsync();
  };

  const iconStyle = {
    left: isWeb ? 0 : -spacing.core["25"],
    marginRight: isWeb ? spacing.core["25"] : 0,
  };

  return (
    <Pressable style={[styles.container(isFollowing), style]} onPress={handlePress}>
      <Icon name={isFollowing ? "Check" : "Plus"} size="xxs" color={isFollowing ? "onTertiary" : "primary"} style={iconStyle} strokeWidth={2} />
      <Text color={isFollowing ? "onTertiary" : "primary"} size={4}>
        {isFollowing ? "Følger" : "Følg"}
      </Text>
    </Pressable>
  );
};

const styles = StyleSheet.create((theme) => ({
  container: (isFollowing: boolean) => ({
    backgroundColor: isFollowing ? theme.color.background.tertiary : "transparent",
    borderWidth: 1,
    borderColor: theme.color.background.tertiary,
    paddingHorizontal: theme.spacing.core["100"],
    paddingVertical: theme.spacing.core["50"],
    borderRadius: theme.dimension.borderRadius.round,
    flexDirection: "row",
    alignItems: "center",
  }),
  icon: {
    // backgroundColor: "#8EB1C7",
    // marginRight: theme.spacing.core["25"],
    left: -theme.spacing.core["25"],
  },
  loading: {
    transform: [{ scale: 0.8 }],
  },
}));
