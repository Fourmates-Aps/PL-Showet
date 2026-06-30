import { useFollowing, useUserProfile } from "@/api/profile";
import { ProfilesList } from "@/components/profile/ProfilesList";
import { Screen } from "@/components/Screen";

export default function FollowingScreen() {
  const { data: userProfile } = useUserProfile();
  const { data, isLoading } = useFollowing(userProfile?.id);

  const expectedNumberOfItems = userProfile?.following ?? 5;

  return (
    <Screen scrollEnabled={false} variant="bare">
      <ProfilesList data={data} loading={isLoading} expectedNumberOfItems={expectedNumberOfItems} />
    </Screen>
  );
}
