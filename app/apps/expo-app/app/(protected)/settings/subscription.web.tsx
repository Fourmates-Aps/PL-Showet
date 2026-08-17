// eslint-disable-next-line no-restricted-imports -- web settings page uses RN primitives directly.
import { ActivityIndicator, Pressable, Text, View } from "react-native";
import { StyleSheet } from "react-native-unistyles";
import { router, useFocusEffect } from "expo-router";
import { useCallback, useState } from "react";
import { IconCrown } from "@tabler/icons-react-native";
import { useActiveEntitlement, useCancelLegacySubscription, useLegacySubscription, useResumeLegacySubscription } from "@/api/subscription";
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
const AMBER = "#FBBF24";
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

// A membership can be in one of three states, each with its own accent:
//   active   → green  (renewing normally)
//   expiring → amber  (cancelled but still inside the paid period — access ends at renewalDate)
//   inactive → gray   (no access)
type MembershipVariant = "active" | "expiring" | "inactive";

const VARIANT_COLOR: Record<MembershipVariant, string> = {
  active: GREEN,
  expiring: AMBER,
  inactive: GRAY,
};

const MembershipCard = ({
  statusText,
  variant,
  createdDate,
  renewalLabel,
  renewalDate,
}: {
  statusText: string;
  variant: MembershipVariant;
  createdDate?: string;
  renewalLabel?: string;
  renewalDate?: string;
}) => {
  const accent = VARIANT_COLOR[variant];
  const pillStyle =
    variant === "active" ? styles.statusActive : variant === "expiring" ? styles.statusExpiring : styles.statusInactive;

  return (
    <View style={styles.card}>
      <View style={styles.cardTop}>
        <View style={styles.crest}>
          <IconCrown size={20} color={GOLD} />
        </View>
        <View style={{ flex: 1 }}>
          <Text style={styles.cardTitle}>Premium medlemskab</Text>
          <View style={[styles.statusPill, pillStyle]}>
            <View style={[styles.statusDot, { backgroundColor: accent }]} />
            <Text style={[styles.statusText, { color: accent }]}>{statusText}</Text>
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
};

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
  const { data: activeEntitlement, refetch } = useActiveEntitlement();
  const [confirming, setConfirming] = useState(false);
  const [cancelling, setCancelling] = useState(false);

  useFocusEffect(
    useCallback(() => {
      syncCustomerInfo();
      return () => {};
    }, []),
  );

  // Cancel the subscription server-side (RevenueCat v2). Web Billing subs are
  // cancelled directly (access kept until expiry); store/promotional grants
  // return a reason and are handled with a message.
  const handleCancel = async () => {
    setCancelling(true);
    try {
      const { data, error } = await supabase.functions.invoke<{ status?: string; reason?: string }>("subscription-cancel", {
        body: {},
      });
      if (error) {
        showToast({ text: "Kunne ikke afmelde lige nu. Skriv til info@plshowet.dk, så hjælper vi dig.", status: "error" });
        return;
      }
      if (data?.status === "cancelled") {
        showToast({ text: "Dit abonnement er afmeldt. Du beholder adgang, indtil det udløber.", status: "success" });
        await syncCustomerInfo();
        refetch();
        setConfirming(false);
        return;
      }
      const reason = data?.reason;
      const text =
        reason === "store"
          ? "Afmeld dit abonnement i App Store eller Google Play."
          : reason === "promotional"
            ? "Dit medlemskab er tildelt af PL Showet og styres ikke her."
            : "Kunne ikke afmelde lige nu. Skriv til info@plshowet.dk, så hjælper vi dig.";
      showToast({ text, status: "error" });
    } finally {
      setCancelling(false);
    }
  };

  if (!activeEntitlement) {
    return (
      <>
        <MembershipCard statusText="Inaktivt medlemskab" variant="inactive" />
        <SettingsSubmit label="Bliv medlem" onPress={() => router.push("/member")} />
      </>
    );
  }

  // Cancelled-but-active (isActive && !willRenew) is the "expiring" state: access runs
  // until expirationDate, then drops to the free tier.
  const variant: MembershipVariant = activeEntitlement.isActive ? (activeEntitlement.willRenew ? "active" : "expiring") : "inactive";
  const statusText = activeEntitlement.isActive
    ? activeEntitlement.willRenew
      ? "Aktivt medlemskab"
      : "Opsagt"
    : "Inaktivt medlemskab";

  // Only Web Billing (RC Billing / Stripe) subscriptions can be self-cancelled here.
  // Store subs (App Store / Play) and promotional (comped) grants can't, so the
  // cancel button is hidden for those. NOTE: the web SDK reports `store` lowercase
  // at runtime while the native TS types are uppercase — normalise before comparing.
  const store = String(activeEntitlement.store ?? "").toLowerCase();
  const selfServe = store === "rc_billing" || store === "stripe";
  // Offer "cancel" only while the sub is still renewing. Once it is cancelled
  // (isActive && !willRenew) it is already winding down to expiry — showing a cancel
  // button there is wrong (you can't cancel twice), so swap it for a renew CTA.
  const cancellable = selfServe && !!activeEntitlement.willRenew;
  const cancelled = !!activeEntitlement.isActive && !activeEntitlement.willRenew;

  return (
    <>
      <MembershipCard
        statusText={statusText}
        variant={variant}
        createdDate={formatDate(activeEntitlement.originalPurchaseDate)}
        renewalLabel={activeEntitlement.expirationDate ? (activeEntitlement.willRenew ? "Næste fornyelse" : "Udløber den") : undefined}
        renewalDate={activeEntitlement.expirationDate ? formatDate(activeEntitlement.expirationDate) : undefined}
      />
      {cancellable &&
        (confirming ? (
          <View style={styles.confirmBox}>
            <Text style={styles.confirmText}>Er du sikker på, at du vil afmelde dit abonnement? Du beholder adgang, indtil det udløber.</Text>
            <GhostButton label="Ja, afmeld abonnement" onPress={handleCancel} loading={cancelling} danger />
            <Pressable onPress={() => setConfirming(false)} disabled={cancelling}>
              <Text style={styles.cancelLink}>Fortryd</Text>
            </Pressable>
          </View>
        ) : (
          <GhostButton label="Afmeld abonnement" onPress={() => setConfirming(true)} danger />
        ))}
      {cancelled && (
        <>
          <Text style={styles.cancelledNote}>
            Dit abonnement er opsagt.
            {activeEntitlement.expirationDate ? ` Du beholder adgang indtil ${formatDate(activeEntitlement.expirationDate)}.` : ""}
          </Text>
          <SettingsSubmit label="Forny medlemskab" onPress={() => router.push("/member")} />
        </>
      )}
    </>
  );
};

const ReepaySubscription = () => {
  const subscribe = useSubscribe();
  const { data, error, isLoading } = useLegacySubscription();
  const { mutate: resumeSubscription } = useResumeLegacySubscription();
  const { mutate: cancelSubscription, isPending: cancelling } = useCancelLegacySubscription();
  const [confirming, setConfirming] = useState(false);

  if (error) log("Error fetching user subscription", { error });
  if (isLoading) return <Loading />;

  if (!data || data.state !== "active") {
    return (
      <>
        <MembershipCard statusText="Inaktivt medlemskab" variant="inactive" />
        <SettingsSubmit label="Bliv medlem" onPress={() => subscribe({ source: "reepay_subscription" })} />
      </>
    );
  }

  const renewing = !!(data as any).renewing;
  // state is "active" here (guarded above). !renewing = cancelled but still in period =
  // the "expiring" state (amber): keeps access until next_period_start_date, then downgrades.
  const variant: MembershipVariant = renewing ? "active" : "expiring";
  const statusText = renewing ? (subscriptionStateName[data.state as keyof typeof subscriptionStateName] ?? data.state) : "Opsagt";

  const handleResume = () =>
    resumeSubscription(undefined, {
      onSuccess: () => showToast({ text: "Yay! Vi er glade for at have dig med igen!", status: "success" }),
      onError: () => showToast({ text: "Der opstod en fejl", status: "error" }),
    });

  // Cancel the Frisbii (legacy) subscription server-side via subscription-legacy-cancel.
  // Frisbii cancels with notice_periods_after_current, so access is kept until the
  // current period ends — mirror the RevenueCat cancel UX (inline confirm + toast).
  const handleCancel = () =>
    cancelSubscription(undefined, {
      onSuccess: () => {
        showToast({ text: "Dit abonnement er opsagt. Du beholder adgang, indtil det udløber.", status: "success" });
        setConfirming(false);
      },
      onError: () => showToast({ text: "Kunne ikke opsige lige nu. Skriv til info@plshowet.dk, så hjælper vi dig.", status: "error" }),
    });

  return (
    <>
      <MembershipCard
        statusText={statusText}
        variant={variant}
        createdDate={data.start_date ? formatDate(data.start_date) : undefined}
        renewalLabel={data.next_period_start_date ? (renewing ? "Næste fornyelse" : "Udløber den") : undefined}
        renewalDate={data.next_period_start_date ? formatDate(data.next_period_start_date) : undefined}
      />

      {!renewing && (
        <Text style={styles.cancelledNote}>
          Dit abonnement er opsagt.
          {data.next_period_start_date ? ` Du beholder adgang indtil ${formatDate(data.next_period_start_date)}.` : ""}
        </Text>
      )}

      <View style={styles.actions}>
        <GhostButton label="Opdater betalingsmetode" onPress={() => subscribe({ source: "reepay_subscription" })} />
        {renewing ? (
          confirming ? (
            <View style={styles.confirmBox}>
              <Text style={styles.confirmText}>Er du sikker på, at du vil opsige dit abonnement? Du beholder adgang, indtil det udløber.</Text>
              <GhostButton label="Ja, opsig abonnement" onPress={handleCancel} loading={cancelling} danger />
              <Pressable onPress={() => setConfirming(false)} disabled={cancelling}>
                <Text style={styles.cancelLink}>Fortryd</Text>
              </Pressable>
            </View>
          ) : (
            <GhostButton label="Opsig abonnement" danger onPress={() => setConfirming(true)} />
          )
        ) : (
          <SettingsSubmit label="Genoptag abonnement" onPress={handleResume} />
        )}
      </View>
    </>
  );
};

export default function SubscriptionWeb() {
  const { data: activeEntitlement, isLoading: entitlementLoading } = useActiveEntitlement();
  const { data: legacySubscription, isLoading: legacyLoading } = useLegacySubscription();

  // Route by what actually backs the membership, not by the `promotional` label.
  // A `promotional` entitlement can be EITHER the Frisbii (legacy) bridge — which
  // has an active `legacy_subscriptions` row and must be managed on the Frisbii
  // branch (cancel/resume hit the legacy sub) — OR a plain comped grant with no
  // legacy row. Only an active legacy row belongs on the Frisbii branch; every
  // other active entitlement (real RC sub or comped promo) belongs on the RC
  // branch, which shows "Aktivt" and only offers cancel for self-serve subs.
  const legacyActive = legacySubscription?.state === "active";
  const showRevenueCatBranch = !!activeEntitlement && !legacyActive;

  return (
    <View>
      <SettingsPageHeader title="Abonnement" subtitle="Se status på dit medlemskab og administrer din betaling." />
      {entitlementLoading || legacyLoading ? <Loading /> : showRevenueCatBranch ? <InAppPurchaseSubscription /> : <ReepaySubscription />}
    </View>
  );
}

const styles = StyleSheet.create({
  card: { backgroundColor: PANEL, borderWidth: 1, borderColor: BORDER, borderRadius: 18, padding: 20, marginBottom: 20 },
  cardTop: { flexDirection: "row", alignItems: "center", gap: 14, marginBottom: 18 },
  crest: { width: 44, height: 44, borderRadius: 13, backgroundColor: GOLD_SOFT, alignItems: "center", justifyContent: "center" },
  cardTitle: { fontFamily: "Anton", fontSize: 18, color: CLOUD, marginBottom: 6 },
  statusPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    alignSelf: "flex-start",
    borderRadius: 999,
    paddingVertical: 3,
    paddingHorizontal: 9,
  },
  statusActive: { backgroundColor: "rgba(74,222,128,0.12)" },
  statusExpiring: { backgroundColor: "rgba(251,191,36,0.12)" },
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
  cancelledNote: { fontFamily: "Inter", fontSize: 13, lineHeight: 20, color: AMBER, textAlign: "center", marginTop: -6, marginBottom: 16 },
  ghostDanger: { backgroundColor: "rgba(248,113,113,0.1)", borderColor: "rgba(248,113,113,0.28)" },
  confirmBox: { gap: 12 },
  confirmText: { fontFamily: "Inter", fontSize: 13, lineHeight: 20, color: GRAY, textAlign: "center" },
  cancelLink: {
    fontFamily: "InterSemiBold",
    fontSize: 13,
    color: GRAY,
    textAlign: "center",
    paddingVertical: 6,
    _web: { cursor: "pointer" as any },
  },
  ghostDangerText: { color: RED },

  loading: { paddingVertical: 48, alignItems: "center" },
});
