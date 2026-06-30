import { useFollowing, useProfile } from "@/api/profile";
import { ProfilesList } from "@/components/profile/ProfilesList";
import { Screen } from "@/components/Screen";
import { useRouteId } from "@/utils/useRouteId";

export default function FollowingScreen() {
  const { id } = useRouteId();
  const profile = useProfile(id);
  const { data, isLoading } = useFollowing(id);

  const expectedNumberOfItems = profile.data?.following ?? 5;

  return (
    <Screen scrollEnabled={false} variant="bare">
      <ProfilesList data={data} loading={isLoading} expectedNumberOfItems={expectedNumberOfItems} />
    </Screen>
  );
}
