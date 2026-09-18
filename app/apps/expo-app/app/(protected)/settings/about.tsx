// eslint-disable-next-line no-restricted-imports -- matches the sibling settings screens, which style RN primitives directly.
import { Platform, Pressable, ScrollView, Text, View } from "react-native";
import { StyleSheet } from "react-native-unistyles";
import Constants from "expo-constants";
import * as Device from "expo-device";
import { useUpdates } from "expo-updates";
import { SettingsPageHeader } from "@/components/settings/SettingsPageHeader";
import { persistor } from "@/redux/store";

/**
 * Build, runtime and device information — a device-only screen used by support,
 * so there is no web twin. Restyled to the settings design (heading block,
 * grouped cards); every value and the "Ryd indhold" action are unchanged.
 */

const DARK = "#0E0A16";
const PANEL = "#1C1625";
const GRAY = "#9CA3AF";
const CLOUD = "#FAF9FB";
const BORDER = "rgba(255,255,255,0.08)";

interface InfoItemProps {
  label: string;
  value?: string | number | null;
  last?: boolean;
}

function InfoItem({ label, value, last }: InfoItemProps) {
  if (!value) return null;

  return (
    <View style={[styles.row, !last && styles.rowDivider]}>
      <Text style={styles.rowLabel}>{label}</Text>
      <Text style={styles.rowValue} numberOfLines={1}>
        {value}
      </Text>
    </View>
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
    <ScrollView style={styles.page} contentContainerStyle={styles.pageContent} showsVerticalScrollIndicator={false}>
      <View style={styles.inner}>
        <SettingsPageHeader title="Teknisk info" subtitle="Version og teknisk information om appen — nyttigt hvis du skriver til support." />

        <Text style={styles.groupLabel}>APP</Text>
        <View style={styles.group}>
          <InfoItem label="Version" value={Constants.expoConfig?.version} />
          <InfoItem label="Build Number" value={buildVersion} />
          <InfoItem label="Runtime Version" value={currentlyRunning?.runtimeVersion} last />
        </View>

        <Text style={styles.groupLabel}>OPDATERING</Text>
        <View style={styles.group}>
          <InfoItem label="Status" value={getUpdateStatus()} />
          <InfoItem label="ID" value={currentlyRunning?.updateId} last />
        </View>

        <Text style={styles.groupLabel}>ENHED</Text>
        <View style={styles.group}>
          <InfoItem label="Brand" value={`${Device.deviceName}`} />
          <InfoItem label="Model" value={Device.modelId ?? Device.modelName} />
          <InfoItem label="Operativsystem" value={platformInfo} />
          <InfoItem label="Årgang" value={Device.deviceYearClass} last={!__DEV__} />
          {__DEV__ && <InfoItem label="Build Mode" value="Development" last />}
        </View>

        <Pressable onPress={handlePurgeData} style={styles.purge}>
          <Text style={styles.purgeText}>Ryd indhold</Text>
        </Pressable>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: DARK },
  pageContent: { flexGrow: 1, paddingBottom: 80 },
  inner: { paddingHorizontal: 20, paddingTop: 28 },

  groupLabel: { fontFamily: "InterSemiBold", fontSize: 11, letterSpacing: 1.6, color: GRAY, marginBottom: 10, marginLeft: 4 },
  group: {
    backgroundColor: PANEL,
    borderWidth: 1,
    borderColor: BORDER,
    borderRadius: 16,
    overflow: "hidden",
    marginBottom: 26,
  },
  row: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 16, paddingVertical: 13, paddingHorizontal: 16 },
  rowDivider: { borderBottomWidth: 1, borderBottomColor: BORDER },
  rowLabel: { fontFamily: "Inter", fontSize: 13.5, color: GRAY },
  rowValue: { fontFamily: "InterSemiBold", fontSize: 13.5, color: CLOUD, flexShrink: 1 },

  purge: { alignSelf: "center", paddingVertical: 10 },
  purgeText: { fontFamily: "InterSemiBold", fontSize: 13, color: GRAY, textDecorationLine: "underline" },
});
