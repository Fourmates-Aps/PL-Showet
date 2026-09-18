import { useFollowing, useUserProfile } from "@/api/profile";
import { ProfilesList } from "@/components/profile/ProfilesList";
import { View } from "react-native";
import { StyleSheet } from "react-native-unistyles";

export default function FollowingScreen() {
  const { data: userProfile } = useUserProfile();
  const { data, isLoading } = useFollowing(userProfile?.id);

  const expectedNumberOfItems = userProfile?.following ?? 5;

  return (
    <View style={styles.page}>
      <ProfilesList data={data} loading={isLoading} expectedNumberOfItems={expectedNumberOfItems} />
    </View>
  );
}

const styles = StyleSheet.create({
  // The site's ground, so these lists sit on the same colour as the rest of the app.
  page: { flex: 1, backgroundColor: "#0E0A16" },
});
