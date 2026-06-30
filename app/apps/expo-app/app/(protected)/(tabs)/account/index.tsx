import { useUserProfileId } from "@/api/profile";
import { Profile } from "@/components/profile/Profile";
import { Screen } from "@/components/Screen";

export default function Account() {
  const userId = useUserProfileId();

  return (
    <Screen variant="bare" webHasMaxWidth={false}>
      <Profile id={userId} isAccountRoute />
    </Screen>
  );
}
