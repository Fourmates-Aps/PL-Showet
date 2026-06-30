import { useFollowers, useProfile } from "@/api/profile";
import { ProfilesList } from "@/components/profile/ProfilesList";
import { Screen } from "@/components/Screen";
import { useRouteId } from "@/utils/useRouteId";

export default function FollowersScreen() {
  const { id } = useRouteId();
  const profile = useProfile(id);
  const { data, isLoading } = useFollowers(id);

  const expectedNumberOfItems = profile.data?.followers ?? 5;

  return (
    <Screen scrollEnabled={false} variant="bare">
      <ProfilesList data={data} loading={isLoading} expectedNumberOfItems={expectedNumberOfItems} />
    </Screen>
  );
}
