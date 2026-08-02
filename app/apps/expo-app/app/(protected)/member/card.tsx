import { useUserProfile } from "@/api/profile";
import { Button } from "@/components/Button";
import { MembershipCard } from "@/components/member/MembershipCard";
import { Loading } from "@/components/paywall/Paywall";
import { Screen } from "@/components/Screen";
import { Text } from "@/components/text/Text";
import { useIsMember } from "@/utils/useUserProfile";
import { Redirect, router } from "expo-router";
import { View } from "react-native";
import { StyleSheet } from "react-native-unistyles";

export default function MembershipCardScreen() {
  const { data: profile, isLoading } = useUserProfile();
  const isMember = useIsMember();

  if (isLoading || !profile) {
    return (
      <Screen center>
        <Loading />
      </Screen>
    );
  }

  // Non-members can't hold a card — send them to the join flow.
  if (!isMember) {
    return <Redirect href="/member" />;
  }

  return (
    <Screen contentContainerStyle={styles.content}>
      <Text style={styles.title}>DIT MEDLEMSKORT</Text>

      <MembershipCard profile={profile} />

      <View style={styles.actions}>
        <Button variant="secondary" iconProps={{ hidden: true }} onPress={() => router.push("/member/success/benefits")}>
          Fordele & rabatkoder
        </Button>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create((theme) => ({
  content: {
    alignItems: "center",
    paddingHorizontal: theme.spacing.page.horizontal,
    paddingTop: theme.spacing.core[200],
    paddingBottom: theme.spacing.core[400],
    gap: theme.spacing.core[250],
  },
  title: {
    fontFamily: "Anton",
    fontSize: 30,
    letterSpacing: 0.5,
    color: "#FF3366",
    textTransform: "uppercase",
    textAlign: "center",
  },
  actions: {
    width: "100%",
    alignItems: "center",
  },
}));
