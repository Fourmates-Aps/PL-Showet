// eslint-disable-next-line no-restricted-imports -- web settings page uses RN primitives directly.
import { ActivityIndicator, Pressable, Text, View } from "react-native";
import { StyleSheet } from "react-native-unistyles";
import { router, useFocusEffect, useLocalSearchParams } from "expo-router";
import { useCallback, useEffect, useState } from "react";
import { IconCreditCard, IconCrown } from "@tabler/icons-react-native";
import { useActiveEntitlement, useCancelLegacySubscription, useLegacySubscription, useLegacyUpdateCard, useResumeLegacySubscription, useSubscriptionPortal } from "@/api/subscription";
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
  const premium = variant !== "inactive";

  return (
    <View style={[styles.card, premium && styles.cardPremium]}>
      {/* A thin accent bar in the state colour reads the membership status at a glance. */}
      <View style={[styles.cardAccent, { backgroundColor: accent }]} />
      <View style={styles.cardTop}>
        <View style={[styles.crest, premium && styles.crestPremium]}>
          <IconCrown size={22} color={premium ? GOLD : GRAY} />
        </View>
        <View style={{ flex: 1 }}>
          <Text style={styles.cardEyebrow}>PL KLUBBEN</Text>
          <Text style={styles.cardTitle}>Premium medlemskab</Text>
        </View>
        <View style={[styles.statusPill, pillStyle]}>
          <View style={[styles.statusDot, { backgroundColor: accent }]} />
          <Text style={[styles.statusText, { color: accent }]}>{statusText}</Text>
        </View>
      </View>

      {(!!createdDate || !!renewalLabel) && (
        <View style={styles.infoBlock}>
          {!!createdDate && <InfoRow label="Oprettet" value={createdDate} last={!renewalLabel} />}
          {!!renewalLabel && <InfoRow label={renewalLabel} value={renewalDate ?? "—"} last />}
        </View>
      )}
    </View>
  );
};

const GhostButton = ({
  label,
  onPress,
  danger,
  loading,
  icon,
}: {
  label: string;
  onPress: () => void;
  danger?: boolean;
  loading?: boolean;
  icon?: React.ReactNode;
}) => (
  <Pressable style={[styles.ghost, danger && styles.ghostDanger]} onPress={onPress} disabled={loading} accessibilityRole="button">
    {loading ? (
      <ActivityIndicator size="small" color={danger ? RED : CLOUD} />
    ) : (
      <View style={styles.ghostInner}>
        {icon}
        <Text style={[styles.ghostText, danger && styles.ghostDangerText]}>{label}</Text>
      </View>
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
  const portal = useSubscriptionPortal();

  // Open the RevenueCat customer portal (Web Billing) so the member can change
  // their card. The URL is single-use, so it's minted on click.
  const openPortal = async () => {
    try {
      const { url, reason } = await portal.mutateAsync();
      if (url) {
        window.open(url, "_blank", "noopener,noreferrer");
        return;
      }
      const text =
        reason === "store"
          ? "Skift betalingsmetode i App Store eller Google Play."
          : reason === "promotional"
            ? "Dit medlemskab er tildelt af PL Showet og styres ikke her."
            : "Kunne ikke åbne betalingsportalen lige nu. Skriv til info@plshowet.dk, så hjælper vi dig.";
      showToast({ text, status: "error" });
    } catch {
      showToast({ text: "Kunne ikke åbne betalingsportalen lige nu. Skriv til info@plshowet.dk, så hjælper vi dig.", status: "error" });
    }
  };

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
      <View style={styles.actions}>
        {selfServe && activeEntitlement.isActive && (
          <GhostButton
            label="Opdater betalingsmetode"
            onPress={openPortal}
            loading={portal.isPending}
            icon={<IconCreditCard size={17} color={CLOUD} />}
          />
        )}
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
      </View>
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
  const updateCard = useLegacyUpdateCard();
  const [confirming, setConfirming] = useState(false);

  // Open a Frisbii-hosted card-change page for the EXISTING subscription (mirrors
  // the RevenueCat portal), rather than re-running a fresh signup checkout.
  const openCardUpdate = async () => {
    try {
      const url = await updateCard.mutateAsync();
      if (url) {
        window.open(url, "_blank", "noopener,noreferrer");
        return;
      }
      showToast({ text: "Kunne ikke åbne betalingssiden lige nu. Skriv til info@plshowet.dk, så hjælper vi dig.", status: "error" });
    } catch {
      showToast({ text: "Kunne ikke åbne betalingssiden lige nu. Skriv til info@plshowet.dk, så hjælper vi dig.", status: "error" });
    }
  };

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
        <GhostButton label="Opdater betalingsmetode" onPress={openCardUpdate} loading={updateCard.isPending} icon={<IconCreditCard size={17} color={CLOUD} />} />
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

  // The Frisbii card-change page redirects back here with ?card=updated|cancelled.
  const params = useLocalSearchParams<{ card?: string }>();
  useEffect(() => {
    if (params.card === "updated") showToast({ text: "Din betalingsmetode er opdateret.", status: "success" });
    else if (params.card === "cancelled") showToast({ text: "Ændringen blev annulleret.", status: "info" });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [params.card]);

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
    <View style={styles.page}>
      <View style={styles.inner}>
        <SettingsPageHeader title="Abonnement" subtitle="Se status på dit medlemskab og administrer din betaling." />
        {entitlementLoading || legacyLoading ? <Loading /> : showRevenueCatBranch ? <InAppPurchaseSubscription /> : <ReepaySubscription />}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  page: { width: "100%" },
  inner: { width: "100%", maxWidth: 560, _web: { marginHorizontal: "auto" as any } },

  card: {
    position: "relative",
    overflow: "hidden",
    backgroundColor: PANEL,
    borderWidth: 1,
    borderColor: BORDER,
    borderRadius: 18,
    padding: 22,
    paddingTop: 24,
    marginBottom: 20,
  },
  // Active/expiring members get a subtle gold sheen + warmer border — the card
  // should feel like a premium membership, not a plain settings row.
  cardPremium: {
    borderColor: "rgba(242,201,76,0.28)",
    _web: {
      background: "linear-gradient(160deg, rgba(242,201,76,0.10) 0%, rgba(28,22,37,1) 55%)" as any,
      boxShadow: "0 10px 34px rgba(0,0,0,0.35)" as any,
    },
  },
  cardAccent: { position: "absolute", top: 0, left: 0, right: 0, height: 3 },
  cardTop: { flexDirection: "row", alignItems: "center", gap: 14, marginBottom: 18 },
  crest: { width: 46, height: 46, borderRadius: 14, backgroundColor: "rgba(255,255,255,0.05)", alignItems: "center", justifyContent: "center" },
  crestPremium: { backgroundColor: GOLD_SOFT, borderWidth: 1, borderColor: "rgba(242,201,76,0.3)" },
  cardEyebrow: { fontFamily: "InterSemiBold", fontSize: 10, letterSpacing: 1.4, color: GOLD, marginBottom: 3 },
  cardTitle: { fontFamily: "Anton", fontSize: 19, color: CLOUD },
  statusPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    alignSelf: "flex-start",
    borderRadius: 999,
    paddingVertical: 4,
    paddingHorizontal: 10,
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
    backgroundColor: "rgba(255,255,255,0.03)",
    borderWidth: 1,
    borderColor: BORDER,
    borderRadius: 12,
    paddingVertical: 14,
    paddingHorizontal: 16,
    alignItems: "center",
    justifyContent: "center",
    _web: { cursor: "pointer" as any, transitionProperty: "border-color, background-color" as any, transitionDuration: "150ms" as any },
  },
  ghostInner: { flexDirection: "row", alignItems: "center", gap: 8 },
  ghostText: { fontFamily: "InterSemiBold", fontSize: 14, color: CLOUD, letterSpacing: 0.3 },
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
