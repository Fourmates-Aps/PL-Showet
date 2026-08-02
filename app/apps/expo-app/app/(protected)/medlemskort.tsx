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

const goBack = () => (router.canGoBack() ? router.back() : router.replace("/account"));

export default function MembershipCardScreen() {
  const userId = useUserProfileId();
  const { data: profile, isLoading } = useUserProfile();

  // Wait for a definitive answer before deciding: no id means redux is still
  // rehydrating; no profile (or loading) means the fetch hasn't resolved. Only
  // redirect once we're certain — otherwise a cold reload briefly bounces a real
  // member to the join flow.
  if (!userId || isLoading || !profile) {
    return (
      <Screen center>
        <Loading />
      </Screen>
    );
  }

  if (!isMember(profile)) {
    return <Redirect href="/member" />;
  }

  return (
    <Screen contentContainerStyle={styles.content}>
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
