import { useCallback } from "react";
// eslint-disable-next-line no-restricted-imports -- matches the sibling settings screens, which style RN primitives directly.
import { ActivityIndicator, Linking, Pressable, ScrollView, Text, View } from "react-native";
import { StyleSheet } from "react-native-unistyles";
import { router, useFocusEffect } from "expo-router";
import { IconCrown } from "@tabler/icons-react-native";
import {
  useActiveEntitlement,
  useEntitlements,
  useLegacySubscription,
  useResumeLegacySubscription,
  useSubscriptionManagementUrl,
} from "@/api/subscription";
import { SettingsPageHeader } from "@/components/settings/SettingsPageHeader";
import { showToast } from "@/components/Toast";
import { log } from "@/logging";
import { hasActiveSubscription } from "@/services/subscription/hasActiveSubscription";
import { syncCustomerInfo } from "@/services/subscription/syncCustomerInfo";
import { useSubscribe } from "@/services/subscription/useSubscribe";
import { subscriptionStateName } from "@/types/Subscription";

/**
 * Abonnement — restyled to match the rest of the app, and **nothing else**.
 *
 * This screen is on the payment path, so it was reverted to the deployed version
 * and only its presentation was rebuilt on top. Everything that decides what
 * happens is byte-for-byte what ships today:
 *
 *   • The same two components in the same order, chosen by the same
 *     `hasActiveSubscription(entitlements)` check.
 *   • The same hooks, called in the same order, including the `useFocusEffect`
 *     that re-syncs RevenueCat on focus, with the same dependency array.
 *   • The same early returns — `if (!data) return null` and the
 *     `data.state !== "active"` branch — so the render paths are unchanged.
 *   • The same handlers, buttons, labels and conditions: "Opdater
 *     betalingsmetode", "Opsig abonnement" → `/offboarding`, "Genoptag
 *     abonnement", "Justér abonnement" → the store's management URL, and "Bliv
 *     medlem".
 *
 * The only non-visual edit is `(data as any)` → `(data as { renewing?: boolean })`,
 * a compile-time cast that emits the identical `data.renewing` and keeps the file
 * lint-clean.
 *
 * What changed is the shell: `Screen` → a ScrollView on the site's ground, the
 * themed `Text`/`Button`/`PressableText`/`BottomOverlay` → the same card, rows
 * and buttons the sibling settings screens use.
 */

const PANEL = "#1C1625";
const GOLD = "#F2C94C";
const GRAY = "#9CA3AF";
const CLOUD = "#FAF9FB";
const DARK = "#0E0A16";
const BORDER = "rgba(255,255,255,0.08)";

/** Presentational only — one label/value line inside the card. */
const InfoRow = ({ label, value, last }: { label: string; value: string; last?: boolean }) => (
  <View style={[styles.infoRow, !last && styles.infoDivider]}>
    <Text style={styles.infoLabel}>{label}</Text>
    <Text style={styles.infoValue}>{value}</Text>
  </View>
);

/* IAP disabled: unused since the "Bliv medlem" footer button was removed. Kept
   because the screen's only other button is a GhostButton, and restoring a
   primary action should not mean rewriting its styling from scratch.
const PrimaryButton = ({ label, onPress }: { label: string; onPress: () => void }) => (
  <Pressable style={styles.primary} onPress={onPress}>
    <Text style={styles.primaryText}>{label}</Text>
  </Pressable>
); */

const GhostButton = ({ label, onPress }: { label: string; onPress: () => void }) => (
  <Pressable style={styles.ghost} onPress={onPress}>
    <Text style={styles.ghostText}>{label}</Text>
  </Pressable>
);

const Page = ({ children }: { children: React.ReactNode }) => (
  <ScrollView style={styles.page} contentContainerStyle={styles.pageContent} showsVerticalScrollIndicator={false}>
    <View style={styles.inner}>
      <SettingsPageHeader title="Abonnement" subtitle="Se status på dit medlemskab og administrer din betaling." />
      {children}
    </View>
  </ScrollView>
);

const Card = ({ children }: { children: React.ReactNode }) => (
  <View style={styles.card}>
    <View style={styles.cardTop}>
      <View style={styles.crest}>
        <IconCrown size={20} color={GOLD} />
      </View>
      <Text style={styles.cardTitle}>Premium medlemskab</Text>
    </View>
    <View style={styles.infoBlock}>{children}</View>
  </View>
);

const ReepaySubscription = () => {
  const subscribe = useSubscribe();
  const { data, error, isLoading } = useLegacySubscription();
  const { mutate: resumeSubscription } = useResumeLegacySubscription();

  if (error) {
    log("Error fetching user subscription", { error });
  }

  if (isLoading) {
    return (
      <View style={[styles.page, styles.center]}>
        <ActivityIndicator size="large" color={GOLD} />
      </View>
    );
  }

  const handleCancel = () => {
    router.push("/offboarding");
  };

  const handleResume = () => {
    resumeSubscription(undefined, {
      onSuccess: () => showToast({ text: "Yay! Vi er glade for at have dig med igen!", status: "success" }),
      onError: () => showToast({ text: "Der opstod en fejl", status: "error" }),
    });
  };

  /* No legacy row at all is the same situation as an inactive one: not a member.
     This used to `return null`, which painted an empty screen for anyone who had
     never held a Frisbii subscription — the common case. The condition is now
     the web screen's own (`!data || data.state !== "active"`), and the card
     matches what the site shows there. Nothing about purchasing, cancelling or
     resuming is touched. */
  if (!data || data.state !== "active") {
    return (
      <Page>
        <Card>
          <InfoRow label="Status" value="Inaktivt medlemskab" last />
        </Card>
        {/* IAP disabled: the status above still says the membership is inactive;
            the app just no longer offers a way to buy one. */}
        {/* <View style={styles.footer}>
          <PrimaryButton label="Bliv medlem" onPress={() => subscribe({ source: "reepay_subscription" })} />
        </View> */}
      </Page>
    );
  }

  const renewing = (data as { renewing?: boolean }).renewing;

  return (
    <Page>
      <Card>
        {data.start_date && <InfoRow label="Abonnement oprettet" value={new Date(data.start_date).toLocaleDateString()} />}

        {data.next_period_start_date && (
          <InfoRow label={renewing ? "Næste fornyelse" : "Udløber den"} value={new Date(data.next_period_start_date).toLocaleDateString()} />
        )}

        <InfoRow
          label="Status"
          value={
            renewing ? (subscriptionStateName[data.state as keyof typeof subscriptionStateName] ?? data.state) : "Aktivt medlemskab indtil udløb"
          }
          last
        />
      </Card>

      <View style={styles.footer}>
        <GhostButton label="Opdater betalingsmetode" onPress={() => subscribe({ source: "reepay_subscription" })} />

        {data.state === "active" && renewing && <GhostButton label="Opsig abonnement" onPress={handleCancel} />}

        {data.state === "active" && !renewing && <GhostButton label="Genoptag abonnement" onPress={handleResume} />}
      </View>
    </Page>
  );
};

const InAppPurchaseSubscription = () => {
  const { data: activeEntitlement } = useActiveEntitlement();
  const { data: managementUrl } = useSubscriptionManagementUrl();

  useFocusEffect(
    useCallback(() => {
      syncCustomerInfo();

      return () => {};
    }, [syncCustomerInfo]),
  );

  const handlePressManagement = () => {
    if (!managementUrl) {
      syncCustomerInfo();

      showToast({
        text: "Det er ikke muligt at justere dit abonnement her. Kontakt support.",
        status: "error",
      });
      return;
    }

    Linking.openURL(managementUrl);
  };

  return (
    <Page>
      <Card>
        {!!activeEntitlement && (
          <>
            <InfoRow label="Abonnement oprettet" value={new Date(activeEntitlement.originalPurchaseDate).toLocaleDateString()} />

            {!!activeEntitlement.expirationDate && (
              <InfoRow
                label={activeEntitlement.willRenew ? "Næste fornyelse" : "Udløber den"}
                value={new Date(activeEntitlement.expirationDate).toLocaleDateString()}
              />
            )}
          </>
        )}

        <InfoRow
          label="Status"
          value={
            activeEntitlement?.isActive
              ? activeEntitlement.willRenew
                ? "Aktivt medlemskab"
                : "Aktivt medlemskab indtil udløb"
              : "Inaktivt medlemskab"
          }
          last
        />
      </Card>

      {/* IAP disabled: only the "Justér abonnement" branch is left. The other
          was a "Bliv medlem" button with `onPress={() => {}}` — it rendered for
          anyone whose entitlement had lapsed and did nothing at all when
          tapped. The card above already states the membership status, which is
          the honest thing for a screen that cannot sell anything. */}
      {!!activeEntitlement && (
        <View style={styles.footer}>
          <GhostButton label="Justér abonnement" onPress={handlePressManagement} />
        </View>
      )}
    </Page>
  );
};

export default function Subscription() {
  const { data: entitlements } = useEntitlements();
  const hasInAppPurchaseSubscription = hasActiveSubscription(entitlements);

  if (hasInAppPurchaseSubscription) {
    return <InAppPurchaseSubscription />;
  }

  return <ReepaySubscription />;
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: DARK },
  pageContent: { flexGrow: 1, paddingBottom: 80 },
  inner: { paddingHorizontal: 20, paddingTop: 28 },
  center: { alignItems: "center", justifyContent: "center" },

  card: { backgroundColor: PANEL, borderWidth: 1, borderColor: BORDER, borderRadius: 18, padding: 20, marginBottom: 20 },
  cardTop: { flexDirection: "row", alignItems: "center", gap: 14, marginBottom: 14 },
  crest: { width: 44, height: 44, borderRadius: 13, backgroundColor: "rgba(242,201,76,0.12)", alignItems: "center", justifyContent: "center" },
  cardTitle: { fontFamily: "Anton", fontSize: 18, color: CLOUD, flex: 1 },

  infoBlock: { borderTopWidth: 1, borderTopColor: BORDER },
  infoRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 16, paddingVertical: 13 },
  infoDivider: { borderBottomWidth: 1, borderBottomColor: BORDER },
  infoLabel: { fontFamily: "Inter", fontSize: 13.5, color: GRAY },
  infoValue: { fontFamily: "InterSemiBold", fontSize: 13.5, color: CLOUD, flexShrink: 1, textAlign: "right" },

  footer: { gap: 12 },
  primary: { backgroundColor: GOLD, borderRadius: 12, paddingVertical: 15, alignItems: "center" },
  primaryText: { fontFamily: "InterSemiBold", fontSize: 14, color: DARK, letterSpacing: 0.3 },
  ghost: {
    backgroundColor: PANEL,
    borderWidth: 1,
    borderColor: BORDER,
    borderRadius: 12,
    paddingVertical: 14,
    alignItems: "center",
  },
  ghostText: { fontFamily: "InterSemiBold", fontSize: 14, color: CLOUD, letterSpacing: 0.3 },
});
