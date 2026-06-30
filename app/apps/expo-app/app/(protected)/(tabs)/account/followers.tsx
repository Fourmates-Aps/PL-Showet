import { useFollowers, useUserProfile } from "@/api/profile";
import { ProfilesList } from "@/components/profile/ProfilesList";
import { Screen } from "@/components/Screen";

export default function FollowersScreen() {
  const { data: userProfile } = useUserProfile();
  const { data, isLoading } = useFollowers(userProfile?.id);

  const expectedNumberOfItems = userProfile?.followers ?? 5;

  return (
    <Screen scrollEnabled={false} variant="bare">
      <ProfilesList data={data} loading={isLoading} expectedNumberOfItems={expectedNumberOfItems} />
    </Screen>
  );
}
