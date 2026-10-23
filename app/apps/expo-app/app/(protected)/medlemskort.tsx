import { useUserProfile, useUserProfileId } from "@/api/profile";
import { Button } from "@/components/Button";
import { Icon } from "@/components/icon/Icon";
import { MembershipCard } from "@/components/member/MembershipCard";
import { Loading } from "@/components/paywall/Paywall";
import { Screen } from "@/components/Screen";
import { Text } from "@/components/text/Text";
import { isMember } from "@/utils/isMember";
import { Redirect, router } from "expo-router";
import { Pressable, View } from "react-native";
import { StyleSheet } from "react-native-unistyles";

// The app's canonical page background (#0E0A16). The shared Screen defaults to
// the theme's background.primary, which is still the older purple (#2D0539); pass
// this so the membership card screen matches the rest of the app.
const APP_BG = "#0E0A16";

const goBack = () => (router.canGoBack() ? router.back() : router.replace("/"));

export default function MembershipCardScreen() {
  const userId = useUserProfileId();
  const { data: profile, isLoading } = useUserProfile();

  
  if (!userId || isLoading || !profile) {
    return (
      <Screen center backgroundColor={APP_BG}>
        <Loading />
      </Screen>
    );
  }

  if (!isMember(profile)) {
    return <Redirect href="/member" />;
  }

  return (
    <Screen contentContainerStyle={styles.content} backgroundColor={APP_BG}>
      <View style={styles.header}>
        <Pressable onPress={goBack} hitSlop={12} style={styles.back} accessibilityRole="button" accessibilityLabel="Tilbage">
          <Icon name="ArrowLeft" size="s" color="primary" />
        </Pressable>
        <Text style={styles.title}>DIT MEDLEMSKORT</Text>
        <View style={styles.back} />
      </View>

      <MembershipCard profile={profile} />

      <View style={styles.actions}>
        <Button variant="primary" iconProps={{ name: "ArrowRight", hidden: true }} onPress={() => router.push("/member/success/benefits")}>
          Fordele & rabatkoder
        </Button>
        <Button variant="secondary" iconProps={{ name: "ArrowRight", hidden: true }} onPress={() => router.push("/settings")}>
          Indstillinger
        </Button>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create((theme) => ({
  content: {
    alignItems: "center",
    paddingHorizontal: theme.spacing.page.horizontal,
    paddingTop: theme.spacing.core[150],
    paddingBottom: theme.spacing.core[400],
    gap: theme.spacing.core[250],
  },
  header: {
    width: "100%",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    maxWidth: 420,
  },
  back: {
    width: 40,
    height: 40,
    alignItems: "center",
    justifyContent: "center",
  },
  title: {
    fontFamily: "Anton",
    fontSize: 28,
    letterSpacing: 0.5,
    color: theme.color.foreground.primary,
    textTransform: "uppercase",
    textAlign: "center",
  },
  actions: {
    width: "100%",
    alignItems: "center",
  },
}));
