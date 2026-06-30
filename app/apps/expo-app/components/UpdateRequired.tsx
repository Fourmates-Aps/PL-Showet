import { Button } from "@/components/Button";
import { Screen } from "@/components/Screen";
import { Text } from "@/components/text/Text";
import { openStoreUrl } from "@/utils/openStoreUrl";
import { useConfig } from "@/utils/useConfig";
import { useEffect } from "react";
import { AppState, Platform } from "react-native";
import { StyleSheet } from "react-native-unistyles";

export function UpdateRequired() {
  const { refetch } = useConfig();

  useEffect(() => {
    const subscription = AppState.addEventListener("change", (state) => {
      if (state === "active") refetch();
    });

    return () => {
      subscription.remove();
    };
  }, []);

  return (
    <Screen center>
      <Text variant="bold" size={6} align="center" style={styles.title}>
        Opdatering påkrævet
      </Text>

      <Button onPress={openStoreUrl}>{`Hent i ${Platform.select({ ios: "App Store", default: "Play Store" })}`}</Button>
    </Screen>
  );
}

const styles = StyleSheet.create((theme) => ({
  container: {},
  icon: {
    alignSelf: "center",
  },
  title: {
    marginBottom: theme.spacing.core[200],
  },
}));
