import { useCallback } from "react";
// eslint-disable-next-line no-restricted-imports -- matches the sibling settings screens, which style RN primitives directly.
import { Pressable, ScrollView, Text, View } from "react-native";
import { StyleSheet } from "react-native-unistyles";
import * as ExpoNotifications from "expo-notifications";
import { useNotifications, useUpdateNoficationSettings } from "@/api/notifications";
import { Image } from "@/components/Image";
import { SettingsPageHeader } from "@/components/settings/SettingsPageHeader";
import { SettingsToggle, SettingsToggleProps } from "@/components/settings/SettingsToggle";
import { Notification } from "@/types/Notifications";
import { useFocusEffect } from "@/utils/useFocusEffect";
import { useNotificationsPermission } from "@/utils/useNotificationsPermission";
import { antonLineBox } from "@/utils/antonLineBox";

/**
 * Push notification settings — a device-only screen, so there is no web twin to
 * mirror. It is restyled to the settings design the rest of the flow now uses:
 * the same heading block, the same grouped cards, the same gold primary button.
 * Every toggle, the permission gate and the premium upsell behave exactly as
 * before.
 */

ExpoNotifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldPlaySound: false,
    shouldSetBadge: false,
    shouldShowBanner: true,
    shouldShowList: true,
  }),
});

const DARK = "#0E0A16";
const PANEL = "#1C1625";
const GOLD = "#F2C94C";
const GRAY = "#9CA3AF";
const CLOUD = "#FAF9FB";
const BORDER = "rgba(255,255,255,0.08)";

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

  /* Permission not granted yet — the pitch, then the system prompt. */
  if (!permission.granted) {
    return (
      <ScrollView style={styles.page} contentContainerStyle={styles.pageContent} showsVerticalScrollIndicator={false}>
        <View style={styles.inner}>
          <Image source={require("@/assets/images/settings/notification.png")} style={styles.image} />
          <Text style={styles.pitchTitle}>Lad det være sidste gang du glemmer at sætte dine Fixtures!</Text>
          <Text style={styles.pitchBody}>
            Få påmindelser når det passer dig:{"\n"}
            F.eks. når en runde åbnes, når den skal til at starte - eller når du rammer plet på et resultat!
          </Text>
          <Pressable style={styles.cta} onPress={enableNotifications}>
            <Text style={styles.ctaText}>{!permission.canAskAgain ? "Åbn indstillinger" : "Aktiver notifikationer"}</Text>
          </Pressable>
        </View>
      </ScrollView>
    );
  }

  return (
    <ScrollView style={styles.page} contentContainerStyle={styles.pageContent} showsVerticalScrollIndicator={false}>
      <View style={styles.inner}>
        <SettingsPageHeader title="Notifikationer" subtitle="Vælg hvad du vil have besked om." />

        <Text style={styles.groupLabel}>GENERELT</Text>
        <View style={styles.group}>
          <View style={styles.toggleRow}>
            <SettingsToggle label="Generelle nyheder" {...handleValue("promotional")} />
          </View>
          <View style={[styles.toggleRow, styles.toggleRowLast]}>
            <SettingsToggle label="Ny episode" {...handleValue("new_episode")} />
          </View>
        </View>

        <Text style={styles.groupLabel}>FIXTURES</Text>
        <View style={styles.group}>
          <View style={styles.toggleRow}>
            <SettingsToggle premium label="Ved ny runde" {...handleValue("fixtures_new_round")} />
          </View>
          <View style={styles.toggleRow}>
            <SettingsToggle premium label="1 time før rundestart" {...handleValue("fixtures_deadline")} />
          </View>
          <View style={styles.toggleRow}>
            <SettingsToggle premium label="Ved manglende indberetning" {...handleValue("fixtures_before_match_start")} />
          </View>
          <View style={styles.toggleRow}>
            <SettingsToggle premium label="Ved korrekt resultat" {...handleValue("fixtures_correct_result")} />
          </View>
          <View style={[styles.toggleRow, styles.toggleRowLast]}>
            <SettingsToggle premium label="Opsummering af runde" {...handleValue("fixtures_round_summary")} />
          </View>
        </View>

        {/* Only members are entered in a draw, so both of these are `premium`
            for the same reason the Fixtures toggles are. */}
        <Text style={styles.groupLabel}>LODTRÆKNINGER</Text>
        <View style={styles.group}>
          <View style={styles.toggleRow}>
            <SettingsToggle premium label="Dagen før en lodtrækning" {...handleValue("prize_draw_soon")} />
          </View>
          <View style={[styles.toggleRow, styles.toggleRowLast]}>
            <SettingsToggle premium label="Når vinderen er fundet" {...handleValue("prize_draw_result")} />
          </View>
        </View>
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
  toggleRow: { paddingHorizontal: 4, borderBottomWidth: 1, borderBottomColor: BORDER },
  toggleRowLast: { borderBottomWidth: 0 },

  // Permission pitch
  image: { width: "100%", aspectRatio: 1, marginBottom: 8 },
  pitchTitle: { fontFamily: "Anton", fontSize: 24, lineHeight: 30, ...antonLineBox(24, 30, 12), color: CLOUD, textAlign: "center" },
  pitchBody: { fontFamily: "Inter", fontSize: 14, lineHeight: 22, color: GRAY, textAlign: "center", marginBottom: 28 },
  cta: { backgroundColor: GOLD, borderRadius: 12, paddingVertical: 15, alignItems: "center" },
  ctaText: { fontFamily: "InterSemiBold", fontSize: 14, color: DARK, letterSpacing: 0.3 },
});
