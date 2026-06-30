import { Screen } from "@/components/Screen";
import { SelectClub } from "@/components/SelectClub";
import { router } from "expo-router";

export default function SelectClubScreen() {
  const handlePress = () => {
    router.back();
  };

  return (
    <Screen variant="modal">
      <SelectClub onPress={handlePress} />
    </Screen>
  );
}
