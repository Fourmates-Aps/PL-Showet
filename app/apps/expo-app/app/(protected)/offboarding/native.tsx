// eslint-disable-next-line no-restricted-imports -- matches the site's screens, which style RN primitives directly.
import { Linking, Platform, Text, View } from "react-native";
import { StyleSheet } from "react-native-unistyles";
import { router } from "expo-router";
import { IconBrandApple, IconBrandGooglePlay } from "@tabler/icons-react-native";
import { useSubscriptionManagementUrl } from "@/api/subscription";
import { BORDER, CLOUD, GOLD, GRAY, OffboardingLayout, PANEL } from "@/components/offboarding/OffboardingLayout";
import { showToast } from "@/components/Toast";
import { wait } from "@/utils/wait";

/**
 * The store hand-off — where the cancellation flow ends for anyone who paid
 * through the App Store or Google Play, because only the store can cancel those.
 *
 * Native-only already (there is a `native.web.tsx` beside it), so this is edited
 * in place. Presentation only: the same management URL, the same error toast,
 * the same wait-then-dismiss, the same double `dismissAll`.
 */

const PLATFORM_NAME = Platform.select({ ios: "Apple", default: "Google" });
const StoreIcon = Platform.OS === "ios" ? IconBrandApple : IconBrandGooglePlay;

export default function CancelNative() {
  const { data: managementUrl } = useSubscriptionManagementUrl();

  const handleGoBack = () => {
    router.dismissAll();
    router.dismissAll();
  };

  const handlePressManagement = async () => {
    if (!managementUrl) {
      showToast({ text: "Det er ikke muligt at justere dit abonnement. Kontakt support.", status: "error" });
      return;
    }

    Linking.openURL(managementUrl);

    await wait(300);

    handleGoBack();
  };

  return (
    <OffboardingLayout
      title={`Du skal afmelde hos ${PLATFORM_NAME}`}
      primaryLabel="Fortsæt afmelding"
      onPrimary={handlePressManagement}
      secondaryLabel="Tilbage til appen"
      onSecondary={handleGoBack}
    >
      <View style={styles.card}>
        <View style={styles.iconWrap}>
          <StoreIcon size={22} color={GOLD} />
        </View>
        <Text style={styles.body}>Da du har betalt gennem {PLATFORM_NAME}, skal du også afmelde hos dem.</Text>
      </View>
    </OffboardingLayout>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
    backgroundColor: PANEL,
    borderWidth: 1,
    borderColor: BORDER,
    borderRadius: 16,
    padding: 18,
  },
  iconWrap: {
    width: 44,
    height: 44,
    borderRadius: 12,
    backgroundColor: "rgba(242,201,76,0.12)",
    alignItems: "center",
    justifyContent: "center",
  },
  body: { flex: 1, fontFamily: "Inter", fontSize: 14.5, lineHeight: 22, color: CLOUD },
  muted: { color: GRAY },
});
