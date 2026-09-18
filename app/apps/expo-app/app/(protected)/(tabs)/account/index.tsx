import { ScrollView, View } from "react-native";
import { StyleSheet } from "react-native-unistyles";
import { useUserProfileId } from "@/api/profile";
import { Profile } from "@/components/profile/Profile";

/**
 * Your own player profile — stats, followers, round rankings and the membership
 * card shortcut.
 *
 * The site has no counterpart: `/account` redirects to `/` there, because on the
 * web the home page *is* the profile. So this screen follows the site's design
 * language rather than a specific page — the same near-black ground the rest of
 * the app now uses, in place of the purple `Screen`.
 *
 * Nothing inside changed: it is the same `Profile` component, with the same
 * season picker, settings shortcut, lifetime stats and round rankings.
 */
export default function Account() {
  const userId = useUserProfileId();

  return (
    <ScrollView style={styles.page} contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
      <View>
        <Profile id={userId} isAccountRoute />
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: "#0E0A16" },
  content: { flexGrow: 1, paddingBottom: 80 },
});
