import { Screen } from "@/components/Screen";
import { SelectClub } from "@/components/SelectClub";
import { PressableText } from "@/components/text/PressableText";
import { Text } from "@/components/text/Text";
import { router } from "expo-router";

const SelectClubScreen = () => {
  const handlePress = async () => {
    router.navigate(`/auth/upload-photo`);
  };

  return (
    <Screen variant="modal">
      <Text variant="smallTitle">Vælg favorithold</Text>
      <SelectClub onPress={handlePress} />
      <PressableText align="center" onPress={() => router.navigate(`/auth/upload-photo`)}>
        Fortsæt uden at vælge hold
      </PressableText>
    </Screen>
  );
};

export default SelectClubScreen;
