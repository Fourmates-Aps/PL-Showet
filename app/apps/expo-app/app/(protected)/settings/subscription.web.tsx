// eslint-disable-next-line no-restricted-imports -- web settings page uses RN primitives directly.
import { ActivityIndicator, Linking, Pressable, Text, View } from "react-native";
import { StyleSheet } from "react-native-unistyles";
import { router, useFocusEffect } from "expo-router";
import { useCallback, useState } from "react";
import { IconCrown } from "@tabler/icons-react-native";
import {
  useActiveEntitlement,
  useEntitlements,
  useLegacySubscription,
  useResumeLegacySubscription,
} from "@/api/subscription";
import { hasActiveSubscription } from "@/services/subscription/hasActiveSubscription";
import { syncCustomerInfo } from "@/services/subscription/syncCustomerInfo";
import { supabase } from "@/supabase/client";
import { useSubscribe } from "@/services/subscription/useSubscribe";
import { subscriptionStateName } from "@/types/Subscription";
import { showToast } from "@/components/Toast";
import { log } from "@/logging";
import { SettingsPageHeader } from "@/components/settings/SettingsPageHeader";
import { SettingsSubmit } from "@/components/settings/SettingsSubmit";

const PANEL = "#1C1625";
const GOLD = "#F2C94C";
const GRAY = "#9CA3AF";
const GREEN = "#4ADE80";
const CLOUD = "#FAF9FB";
const RED = "#F87171";
const BORDER = "rgba(255,255,255,0.08)";
const GOLD_SOFT = "rgba(242,201,76,0.12)";

const formatDate = (value?: string | number | Date | null) =>
  value ? new Date(value).toLocaleDateString("da-DK", { day: "numeric", month: "long", year: "numeric" }) : "—";

const InfoRow = ({ label, value, last }: { label: string; value: string; last?: boolean }) => (
  <View style={[styles.infoRow, !last && styles.infoDivider]}>
    <Text style={styles.infoLabel}>{label}</Text>
    <Text style={styles.infoValue}>{value}</Text>
  </View>
);

const MembershipCard = ({
  statusText,
  active,
  createdDate,
  renewalLabel,
  renewalDate,
}: {
  statusText: string;
  active: boolean;
  createdDate?: string;
  renewalLabel?: string;
  renewalDate?: string;
}) => (
  <View style={styles.card}>
    <View style={styles.cardTop}>
      <View style={styles.crest}>
        <IconCrown size={20} color={GOLD} />
      </View>
      <View style={{ flex: 1 }}>
        <Text style={styles.cardTitle}>Premium medlemskab</Text>
        <View style={[styles.statusPill, active ? styles.statusActive : styles.statusInactive]}>
          <View style={[styles.statusDot, { backgroundColor: active ? GREEN : GRAY }]} />
          <Text style={[styles.statusText, { color: active ? GREEN : GRAY }]}>{statusText}</Text>
        </View>
      </View>
    </View>

    <View style={styles.infoBlock}>
      {!!createdDate && <InfoRow label="Oprettet" value={createdDate} />}
      {!!renewalLabel && <InfoRow label={renewalLabel} value={renewalDate ?? "—"} />}
      <InfoRow label="Status" value={statusText} last />
    </View>
  </View>
);

const GhostButton = ({ label, onPress, danger, loading }: { label: string; onPress: () => void; danger?: boolean; loading?: boolean }) => (
  <Pressable style={[styles.ghost, danger && styles.ghostDanger]} onPress={onPress} disabled={loading}>
    {loading ? (
      <ActivityIndicator size="small" color={danger ? RED : CLOUD} />
    ) : (
      <Text style={[styles.ghostText, danger && styles.ghostDangerText]}>{label}</Text>
    )}
  </Pressable>
);

const Loading = () => (
  <View style={styles.loading}>
    <ActivityIndicator size="small" color={GOLD} />
  </View>
);

const InAppPurchaseSubscription = () => {
  const { data: activeEntitlement } = useActiveEntitlement();
  const [managing, setManaging] = useState(false);

  useFocusEffect(
    useCallback(() => {
      syncCustomerInfo();
      return () => {};
    }, []),
  );

  // Mint a fresh single-use customer-portal URL on click (change + cancel live there).
  const handleManage = async () => {
    setManaging(true);
    try {
      const { data, error } = await supabase.functions.invoke<{ url: string | null; reason?: string }>("subscription-portal", {
        body: {},
      });
      const url = error ? null : (data?.url ?? null);
      if (url) {
        Linking.openURL(url);
        return;
      }
      const reason = data?.reason;
      const text =
        reason === "promotional"
          ? "Dit medlemskab er tildelt af PL Showet og styres ikke her."
          : reason === "store"
            ? "Administrer dit abonnement i App Store eller Google Play."
            : "Kunne ikke åbne abonnementsstyring lige nu. Skriv til info@plshowet.dk, så hjælper vi dig.";
      showToast({ text, status: "error" });
    } finally {
      setManaging(false);
    }
  };

  if (!activeEntitlement) {
    return (
      <>
        <MembershipCard statusText="Inaktivt medlemskab" active={false} />
        <SettingsSubmit label="Bliv medlem" onPress={() => router.push("/member")} />
      </>
    );
  }

  const statusText = activeEntitlement.isActive
    ? activeEntitlement.willRenew
      ? "Aktivt medlemskab"
      : "Aktivt indtil udløb"
    : "Inaktivt medlemskab";

  return (
    <>
      <MembershipCard
        statusText={statusText}
        active={!!activeEntitlement.isActive}
        createdDate={formatDate(activeEntitlement.originalPurchaseDate)}
        renewalLabel={activeEntitlement.expirationDate ? (activeEntitlement.willRenew ? "Næste fornyelse" : "Udløber den") : undefined}
        renewalDate={activeEntitlement.expirationDate ? formatDate(activeEntitlement.expirationDate) : undefined}
      />
      <GhostButton label="Administrer abonnement" onPress={handleManage} loading={managing} />
      <Text style={styles.manageHint}>Skift plan eller opsig via RevenueCats sikre portal.</Text>
    </>
  );
};

const ReepaySubscription = () => {
  const subscribe = useSubscribe();
  const { data, error, isLoading } = useLegacySubscription();
  const { mutate: resumeSubscription } = useResumeLegacySubscription();

  if (error) log("Error fetching user subscription", { error });
  if (isLoading) return <Loading />;

  if (!data || data.state !== "active") {
    return (
      <>
        <MembershipCard statusText="Inaktivt medlemskab" active={false} />
        <SettingsSubmit label="Bliv medlem" onPress={() => subscribe({ source: "reepay_subscription" })} />
      </>
    );
  }

  const renewing = !!(data as any).renewing;
  const statusText = renewing
    ? subscriptionStateName[data.state as keyof typeof subscriptionStateName] ?? data.state
    : "Aktivt indtil udløb";

  const handleResume = () =>
    resumeSubscription(undefined, {
      onSuccess: () => showToast({ text: "Yay! Vi er glade for at have dig med igen!", status: "success" }),
      onError: () => showToast({ text: "Der opstod en fejl", status: "error" }),
    });

  return (
    <>
      <MembershipCard
        statusText={statusText}
        active
        createdDate={data.start_date ? formatDate(data.start_date) : undefined}
        renewalLabel={data.next_period_start_date ? (renewing ? "Næste fornyelse" : "Udløber den") : undefined}
        renewalDate={data.next_period_start_date ? formatDate(data.next_period_start_date) : undefined}
      />

      <View style={styles.actions}>
        <GhostButton label="Opdater betalingsmetode" onPress={() => subscribe({ source: "reepay_subscription" })} />
        {renewing ? (
          <GhostButton label="Opsig abonnement" danger onPress={() => router.push("/offboarding")} />
        ) : (
          <SettingsSubmit label="Genoptag abonnement" onPress={handleResume} />
        )}
      </View>
    </>
  );
};

export default function SubscriptionWeb() {
  const { data: entitlements } = useEntitlements();
  const hasInAppPurchaseSubscription = hasActiveSubscription(entitlements);

  return (
    <View>
      <SettingsPageHeader title="Abonnement" subtitle="Se status på dit medlemskab og administrer din betaling." />
      {hasInAppPurchaseSubscription ? <InAppPurchaseSubscription /> : <ReepaySubscription />}
    </View>
  );
}

const styles = StyleSheet.create({
  card: { backgroundColor: PANEL, borderWidth: 1, borderColor: BORDER, borderRadius: 18, padding: 20, marginBottom: 20 },
  cardTop: { flexDirection: "row", alignItems: "center", gap: 14, marginBottom: 18 },
  crest: { width: 44, height: 44, borderRadius: 13, backgroundColor: GOLD_SOFT, alignItems: "center", justifyContent: "center" },
  cardTitle: { fontFamily: "Anton", fontSize: 18, color: CLOUD, marginBottom: 6 },
  statusPill: { flexDirection: "row", alignItems: "center", gap: 6, alignSelf: "flex-start", borderRadius: 999, paddingVertical: 3, paddingHorizontal: 9 },
  statusActive: { backgroundColor: "rgba(74,222,128,0.12)" },
  statusInactive: { backgroundColor: "rgba(255,255,255,0.06)" },
  statusDot: { width: 6, height: 6, borderRadius: 3 },
  statusText: { fontFamily: "InterSemiBold", fontSize: 11, letterSpacing: 0.3 },

  infoBlock: { borderTopWidth: 1, borderTopColor: BORDER },
  infoRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingVertical: 13 },
  infoDivider: { borderBottomWidth: 1, borderBottomColor: BORDER },
  infoLabel: { fontFamily: "Inter", fontSize: 13.5, color: GRAY },
  infoValue: { fontFamily: "InterSemiBold", fontSize: 13.5, color: CLOUD },

  actions: { gap: 12 },
  ghost: {
    backgroundColor: PANEL,
    borderWidth: 1,
    borderColor: BORDER,
    borderRadius: 12,
    paddingVertical: 14,
    alignItems: "center",
    _web: { cursor: "pointer" as any },
  },
  ghostText: { fontFamily: "InterSemiBold", fontSize: 14, color: CLOUD, letterSpacing: 0.3 },
  manageHint: { fontFamily: "Inter", fontSize: 12, color: GRAY, textAlign: "center", marginTop: 10 },
  ghostDanger: { backgroundColor: "rgba(248,113,113,0.1)", borderColor: "rgba(248,113,113,0.28)" },
  ghostDangerText: { color: RED },

  loading: { paddingVertical: 48, alignItems: "center" },
});
