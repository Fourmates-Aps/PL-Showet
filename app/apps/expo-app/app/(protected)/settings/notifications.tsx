import { useNotifications, useUpdateNoficationSettings } from "@/api/notifications";
import { BottomOverlay } from "@/components/BottomOverlay";
import { Button } from "@/components/Button";
import { Image } from "@/components/Image";
import { Screen } from "@/components/Screen";
import { SettingsItemContainer } from "@/components/settings/SettingsItemContainer";
import { SettingsToggle, SettingsToggleProps } from "@/components/settings/SettingsToggle";
import { Text } from "@/components/text/Text";
import { Notification } from "@/types/Notifications";
import { useFocusEffect } from "@/utils/useFocusEffect";
import { useNotificationsPermission } from "@/utils/useNotificationsPermission";
import * as ExpoNotifications from "expo-notifications";
import { useCallback } from "react";
import { View } from "react-native";
import { StyleSheet } from "react-native-unistyles";

ExpoNotifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldPlaySound: false,
    shouldSetBadge: false,
    shouldShowBanner: true,
    shouldShowList: true,
  }),
});

export default function Notifications() {
  const { data } = useNotifications();
  const { mutate: update } = useUpdateNoficationSettings();
  const { permission, enableNotifications, checkPermissions } = useNotificationsPermission();

  const handleValue = (setting: keyof Notification): Pick<SettingsToggleProps, "value" | "onValueChange"> => {
    const value = (data?.[setting] ?? false) as boolean;

    return {
      value,
      onValueChange: (updatedValue) => update({ [setting]: updatedValue }),
    };
  };

  useFocusEffect(
    useCallback(() => {
      checkPermissions();
    }, [checkPermissions]),
  );

  if (!permission) return null;

  if (permission?.granted) {
    return (
      <Screen variant="modal">
        <SettingsItemContainer>
          <SettingsToggle label="Generelle nyheder" {...handleValue("promotional")} />
        </SettingsItemContainer>

        <SettingsItemContainer>
          <SettingsToggle label="Ny episode" {...handleValue("new_episode")} />
        </SettingsItemContainer>

        <Text variant="bold" style={styles.label}>
          Fixtures
        </Text>

        <SettingsItemContainer>
          <SettingsToggle premium label="Ved ny runde" {...handleValue("fixtures_new_round")} />
          <SettingsToggle premium label="1 time før rundestart" {...handleValue("fixtures_deadline")} />
          <SettingsToggle premium label="Ved manglende indberetning" {...handleValue("fixtures_before_match_start")} />
          <SettingsToggle premium label="Ved korrekt resultat" {...handleValue("fixtures_correct_result")} />
          <SettingsToggle premium label="Opsummering af runde" {...handleValue("fixtures_round_summary")} />
        </SettingsItemContainer>
      </Screen>
    );
  }

  return (
    <Screen variant="bare" center scrollEnabled={false}>
      <Image source={require("@/assets/images/settings/notification.png")} style={styles.image} />
      <View style={styles.content}>
        <Text variant="h4" align="center">
          Lad det være sidste gang du glemmer at sætte dine Fixtures!
        </Text>
        <Text variant="body" align="center">
          Få påmindelser når det passer dig:{"\n"}
          F.eks. når en runde åbnes, når den skal til at starte - eller når du rammer plet på et resultat!
        </Text>
      </View>
      <BottomOverlay>
        <Button variant="secondary" onPress={enableNotifications}>
          {!permission?.canAskAgain ? "Åbn indstillinger" : "Aktiver notifikationer"}
        </Button>
      </BottomOverlay>
    </Screen>
  );
}

export const styles = StyleSheet.create((theme) => ({
  header: {},
  image: {
    width: "100%",
    aspectRatio: 1,
    left: "2%",
    marginTop: theme.spacing.core[300],
  },
  content: {
    width: "80%",
    alignSelf: "center",
  },
  label: {
    marginBottom: theme.spacing.core[50],
  },
}));
