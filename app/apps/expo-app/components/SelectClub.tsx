import { ClubCard } from "@/components/onboarding/ClubCard";
import { ClubName } from "@/types/club";
import { StyleProp, View, ViewStyle } from "react-native";
import { StyleSheet } from "react-native-unistyles";
import { useClubPicker } from "@/api/clubs";
import { getClub } from "@/utils/getClub";
import { useUpdateUserProfile } from "@/api/profile";

interface SelectClubProps {
  style?: StyleProp<ViewStyle>;
  onPress?: () => void;
}

export const SelectClub = ({ style, onPress }: SelectClubProps) => {
  const { mutateAsync: updateUserProfile } = useUpdateUserProfile();

  /* The club list is admin-managed, so it comes from the database rather than a
     hardcoded map. Retired clubs are hidden from the picker but keep working
     everywhere else, so nobody who already supports one loses their badge. */
  const { premierLeague, championship, unassigned } = useClubPicker();
  const clubs = [...premierLeague, ...championship, ...unassigned];

  const handlePress = async (fan_of: ClubName) => {
    await updateUserProfile({ fan_of });
    onPress?.();
  };

  return (
    <View style={[styles.container, style]}>
      {clubs.map(({ code }) => (
        <ClubCard club={getClub(code)} code={code} key={code} onPress={() => handlePress(code)} />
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
