import { BottomOverlay } from "@/components/BottomOverlay";
import { Row } from "@/components/Row";
import { Screen } from "@/components/Screen";
import { PressableText } from "@/components/text/PressableText";
import { Text } from "@/components/text/Text";
import { persistor } from "@/redux/store";
import Constants from "expo-constants";
import * as Device from "expo-device";
import { useUpdates } from "expo-updates";
import { Platform } from "react-native";
import { StyleSheet } from "react-native-unistyles";

interface InfoItemProps {
  label: string;
  value?: string | number | null;
}

function InfoItem({ label, value }: InfoItemProps) {
  if (!value) return null;

  return (
    <Row style={styles.row}>
      <Text color="dimmed">{label}</Text>
      <Text color="dimmed">{value}</Text>
    </Row>
  );
}

export default function AboutScreen() {
  const { isUpdateAvailable, isUpdatePending, currentlyRunning } = useUpdates();

  // Build version/number
  const buildVersion = Platform.select({
    android: Constants.expoConfig?.android?.versionCode?.toString() ?? "Ukendt",
    default: undefined,
  });

  // Platform info
  const platformInfo = `${Platform.OS} ${Platform.Version}`;

  // OTA update status
  const getUpdateStatus = () => {
    if (isUpdatePending) return "Opdatering kræver genstart";
    if (isUpdateAvailable) return "Opdatering tilgængelig";
    return "Færdiggjort";
  };

  const handlePurgeData = () => {
    persistor.purge();
  };

  return (
    <Screen variant="modal">
      <Text variant="bold" style={styles.header}>
        App
      </Text>
      <InfoItem label="Version" value={Constants.expoConfig?.version} />
      <InfoItem label="Build Number" value={buildVersion} />
      <InfoItem label="Runtime Version" value={currentlyRunning?.runtimeVersion} />

      <Text variant="bold" style={styles.header}>
        Opdatering
      </Text>
      <InfoItem label="Status" value={getUpdateStatus()} />
      <InfoItem label="ID" value={currentlyRunning?.updateId} />

      <Text variant="bold" style={styles.header}>
        Enhed
      </Text>
      <InfoItem label="Brand" value={`${Device.deviceName}`} />
      <InfoItem label="Model" value={Device.modelId ?? Device.modelName} />
      <InfoItem label="Operativsystem" value={platformInfo} />
      <InfoItem label="Årgang" value={Device.deviceYearClass} />

      {__DEV__ && <InfoItem label="Build Mode" value="Development" />}

      {/* {availableUpdate && (
        <SettingsItemContainer>
          <InfoItem label="Available Update" value={availableUpdate.updateId?.slice(0, 8) + "..." ?? "Unknown"} />
          <InfoItem label="Available Runtime" value={availableUpdate.runtimeVersion ?? "Unknown"} />
        </SettingsItemContainer>
      )} */}

      <BottomOverlay>
        <PressableText color="dimmed" style={styles.link} align="center" onPress={handlePurgeData}>
          Ryd indhold
        </PressableText>
      </BottomOverlay>
    </Screen>
  );
}

const styles = StyleSheet.create((theme) => ({
  header: {
    marginTop: theme.spacing.core[100],
    marginBottom: theme.spacing.core[50],
  },
  row: {
    justifyContent: "space-between",
    marginBottom: theme.spacing.core[50],
  },
  link: {
    marginBottom: theme.spacing.core[50],
    textDecorationLine: "underline",
  },
}));
