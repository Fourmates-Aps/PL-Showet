import { ClubCard } from "@/components/onboarding/ClubCard";
import { ClubName, clubs as clubsObject } from "@/types/club";
import { StyleProp, View, ViewStyle } from "react-native";
import { StyleSheet } from "react-native-unistyles";
import { objectEntries } from "@/utils/objectEntries";
import { useUpdateUserProfile } from "@/api/profile";

const clubs = objectEntries(clubsObject);

interface SelectClubProps {
  style?: StyleProp<ViewStyle>;
  onPress?: () => void;
}

export const SelectClub = ({ style, onPress }: SelectClubProps) => {
  const { mutateAsync: updateUserProfile } = useUpdateUserProfile();

  const handlePress = async (fan_of: ClubName) => {
    await updateUserProfile({ fan_of });
    onPress?.();
  };

  return (
    <View style={[styles.container, style]}>
      {clubs.map(([shortName, club]) => (
        <ClubCard club={club} code={shortName} key={shortName} onPress={() => handlePress(shortName)} />
      ))}
    </View>
  );
};

const styles = StyleSheet.create((theme) => ({
  container: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-between",
    marginBottom: theme.spacing.section.separator,
  },
}));
