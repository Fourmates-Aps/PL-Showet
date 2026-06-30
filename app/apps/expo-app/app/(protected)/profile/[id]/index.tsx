import { Profile } from "@/components/profile/Profile";
import { Screen } from "@/components/Screen";
import { useRouteId } from "@/utils/useRouteId";

export default function ProfileScreen() {
  const { id } = useRouteId();

  return (
    <Screen variant="bare" webHasMaxWidth={false}>
      <Profile id={id} />
    </Screen>
  );
}
