import { AuthHeader } from "@/components/auth/AuthHeader";
import { Screen } from "@/components/Screen";
import { SelectClub } from "@/components/SelectClub";
import { PressableText } from "@/components/text/PressableText";
import { router } from "expo-router";

const SelectClubScreen = () => {
  const handlePress = async () => {
    router.navigate(`/auth/upload-photo`);
  };

  return (
    <Screen variant="modal">
      <AuthHeader eyebrow="Næsten inde" title="Vælg dit hold" subtitle="Vi tilpasser klubhuset til dit favorithold." />
      <SelectClub onPress={handlePress} />
      <PressableText align="center" onPress={() => router.navigate(`/auth/upload-photo`)}>
        Fortsæt uden at vælge hold
      </PressableText>
    </Screen>
  );
};

export default SelectClubScreen;
