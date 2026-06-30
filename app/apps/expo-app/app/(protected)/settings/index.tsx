import { BottomOverlay } from "@/components/BottomOverlay";
import { Button } from "@/components/Button";
import { HorizontalSeparator } from "@/components/HorizontalSeparator";
import { Link } from "@/components/Link";
import { Row } from "@/components/Row";
import { Screen } from "@/components/Screen";
import { SettingsItem } from "@/components/settings/SettingsItem";
import { SettingsItemContainer } from "@/components/settings/SettingsItemContainer";
import { isWeb } from "@/utils/isIOS";
import { useConfig } from "@/utils/useConfig";
import { useSubscribe } from "@/services/subscription/useSubscribe";
import { useIsMember } from "@/utils/useUserProfile";
import { router } from "expo-router";
import { StyleSheet } from "react-native-unistyles";
import { useSignOut } from "@/auth/signOut";

export default function Settings() {
  const isMember = useIsMember();
  const subscribe = useSubscribe();
  const { signOut } = useSignOut();
  const { isInAppPurchasesEnabled, isNotificationsEnabled, isContactSupportEnabled } = useConfig();

  const handleSubscriptionPress = () => {
    if (isMember) {
      router.push("/settings/subscription");
      return;
    }

    subscribe({
      source: "settings",
    });
  };

  const handleAboutPress = () => {
    router.push("/settings/about");
  };

  return (
    <Screen variant="modal">
      <SettingsItemContainer>
        <SettingsItem onPress={() => router.push("/settings/account")}>Profil</SettingsItem>
        <SettingsItem onPress={() => router.push("/settings/select-club")}>Favorithold</SettingsItem>
        <SettingsItem onPress={() => router.push("/settings/password")}>Adgangskode</SettingsItem>
      </SettingsItemContainer>

      {isNotificationsEnabled && !isWeb && (
        <SettingsItemContainer>
          <SettingsItem onPress={() => router.push("/settings/notifications")}>Notifikationer</SettingsItem>
        </SettingsItemContainer>
      )}

      {(isInAppPurchasesEnabled || isMember) && (
        <SettingsItemContainer>
          <SettingsItem onPress={handleSubscriptionPress}>{isMember ? "Abonnement" : "Bliv medlem"}</SettingsItem>
          {/* <SettingsItem onPress={() => router.push("/settings/notifications")}>Notifikationer</SettingsItem> */}
        </SettingsItemContainer>
      )}

      {isContactSupportEnabled && (
        <SettingsItemContainer>
          <SettingsItem onPress={() => router.push("/settings/contact")}>Kontakt support</SettingsItem>
          {!isWeb && <SettingsItem onPress={handleAboutPress}>Teknisk info</SettingsItem>}
        </SettingsItemContainer>
      )}

      <Row style={styles.links}>
        <Link align="center" href="https://plshowet.dk/privatlivspolitik/">
          Privatlivspolitik
        </Link>

        <HorizontalSeparator />

        <Link align="center" href="https://plshowet.dk/betingelser/">
          Betingelser
        </Link>
      </Row>

      <BottomOverlay>
        <Button variant="tertiary" onPress={signOut}>
          Log ud
        </Button>
      </BottomOverlay>
    </Screen>
  );
}

const styles = StyleSheet.create({
  links: {
    justifyContent: "center",
  },
});
