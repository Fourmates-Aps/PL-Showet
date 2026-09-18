import { useState } from "react";
// eslint-disable-next-line no-restricted-imports -- mirrors the web membership screen, which styles RN primitives directly.
import { ActivityIndicator, Pressable, ScrollView, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { StyleSheet, withUnistyles } from "react-native-unistyles";
import { router } from "expo-router";
import { IconCheck, IconShieldCheck, IconX } from "@tabler/icons-react-native";
import { useCancelLegacySubscription } from "@/api/subscription";
import { showToast } from "@/components/Toast";
import { log } from "@/logging";
import { hasActiveSubscription } from "@/services/subscription/hasActiveSubscription";
import { purchasePackage } from "@/services/subscription/purchasePackage";
import { restorePurchases } from "@/services/subscription/restorePurchases";
import { usePackages } from "@/services/subscription/usePackages";
import { isIOS, isWeb } from "@/utils/isIOS";
import { wait } from "@/utils/wait";

/**
 * The membership screen, rebuilt to match `member/index.web.tsx` — the badge,
 * the two plan cards with their ribbons and feature lists, the fine print and
 * the legal links, in the site's order and wording.
 *
 * **Presentation only.** The purchase path is the one that ships today: the same
 * `usePackages`, the same `purchasePackage`, the same legacy-subscription
 * cancellation, the same `/member/success` route, the same toasts and the same
 * `beginLoading`/`endLoading` timing. `handleSubmit` gained an optional
 * identifier so each card's own button can name its plan — it still falls back
 * to `selectedPackage`, and the call it makes is unchanged.
 *
 * "Gendan køb" stays on iOS: App Store review requires a restore path, and the
 * website has no equivalent because it has nothing to restore.
 */

export const Loading = withUnistyles(ActivityIndicator, (theme) => ({
  color: theme.color.foreground.primary,
  size: "large",
}));

const DARK = "#0E0A16";
const PANEL = "#1C1625";
const GOLD = "#F2C94C";
const GRAY = "#9CA3AF";
const CLOUD = "#FAF9FB";
const BORDER = "rgba(255,255,255,0.08)";

// Same per-card feature list as the public priser page, so both membership
// surfaces read identically.
const FEATURES = [
  "Adgang til alt indhold – både på lyd & video.",
  "Deltagelse i lodtrækninger om fodboldtrøjer - hver uge",
  "Alle fordele i vores gættespil Fixtures",
  "Spar op til 10% på fodboldrejser til England",
  "Spar 10% på vintage fodboldtrøjer + mystery boxes",
  "Skarpe barpriser til vores events",
];

const dismiss = () => {
  if (router.canGoBack()) router.back();
  else router.replace("/");
};

/* `getProductItems` formats the native price as "39 kr. / mdr" and the web one
   as "39 kr."; the site prints the unit itself, so take the amount either way. */
const priceAmount = (extra?: string) => (extra ?? "").split("/")[0].trim();

const PlanSkeleton = () => (
  <View style={styles.planCard}>
    <View style={[styles.skeleton, { width: "40%", height: 16 }]} />
    <View style={[styles.skeleton, { width: "60%", height: 34, marginTop: 14 }]} />
    <View style={[styles.skeleton, { width: "35%", height: 12, marginTop: 10 }]} />
    <View style={[styles.skeleton, { width: "100%", height: 44, marginTop: 26 }]} />
  </View>
);

type PaywallProps = {
  /* Kept so `member/index.tsx` needs no change. The site's membership screen has
     no hero and titles itself "Bliv medlem", so neither is rendered any more. */
  image?: string;
  title?: string;
};

export function Paywall(_props: PaywallProps) {
  const { packages, selectedPackage, items, isFetchingPackages } = usePackages();
  const [isLoading, setIsLoading] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [buying, setBuying] = useState<string | null>(null);
  const { mutateAsync: cancelLegacySubscription } = useCancelLegacySubscription();
  const insets = useSafeAreaInsets();

  const beginLoading = async () => {
    setIsLoading(true);
    await wait(4000);
    setIsLoading(false);
    setIsSubmitting(true);
  };

  const endLoading = async () => {
    await wait(200);
    setIsLoading(false);
    setIsSubmitting(false);
  };

  const handleSubmit = async (identifier = selectedPackage) => {
    beginLoading();
    setBuying(identifier ?? null);

    try {
      const pkg = packages?.find((item) => item.identifier === identifier);

      if (!pkg) {
        throw new Error("Der opstod en fejl ved køb af medlemskab");
      }

      if (isWeb) {
        router.dismissAll();
      }

      const { customerInfo } = await purchasePackage(pkg);

      endLoading();

      const isMember = hasActiveSubscription(customerInfo.entitlements);

      if (isMember) {
        try {
          await cancelLegacySubscription();
        } catch (error) {
          log("Unable to cancel legacy subscription", { error });
        }

        router.push("/member/success");
      }
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : "Unknown error";

      if (message === "Purchase was cancelled") {
        if (isWeb) {
          location.reload();
        }
        return;
      }

      if (!isWeb) {
        showToast({
          text: "Det var ikke muligt at gennemføre købet. Skriv venligst til info@plshowet.dk",
          status: "error",
          visibilityTime: 10000,
        });

        log("Error purchasing package", { error });
      }
    } finally {
      endLoading();
      setBuying(null);
    }
  };

  const showSkeleton = isFetchingPackages || !packages;
  const busy = isLoading || isSubmitting;

  return (
    <View style={styles.page}>
      <ScrollView contentContainerStyle={[styles.pageContent, { paddingTop: insets.top + 56, paddingBottom: insets.bottom + 40 }]}>
        <View style={styles.inner}>
          <View style={styles.badge}>
            <IconShieldCheck size={14} color={GOLD} />
            <Text style={styles.badgeText}>PL KLUBBEN</Text>
          </View>
          <Text style={styles.h1}>Bliv medlem</Text>
          <Text style={styles.subtitle}>Lås op for alt indhold og en lang række fordele &amp; rabatter!</Text>

          {/* Plans */}
          <View style={styles.plansRow}>
            {showSkeleton ? (
              <>
                <PlanSkeleton />
                <PlanSkeleton />
              </>
            ) : (
              items.map((item) => {
                const highlighted = !!item.headline;
                const isBuying = buying === item.value;
                return (
                  <View key={item.value} style={[styles.planCard, highlighted && styles.planCardHighlighted]}>
                    <View style={styles.titleRow}>
                      <Text style={styles.planTitle}>{item.title}</Text>
                      {!!item.headline && (
                        <View style={styles.ribbon}>
                          <Text style={styles.ribbonText}>{item.headline}</Text>
                        </View>
                      )}
                    </View>
                    <View style={styles.priceRow}>
                      <Text style={styles.planPrice}>{priceAmount(item.extra)}</Text>
                      <Text style={styles.priceUnit}>/ måned</Text>
                    </View>
                    {!!item.description && <Text style={styles.planTotal}>{item.description}</Text>}

                    <View style={styles.features}>
                      {FEATURES.map((f) => (
                        <View key={f} style={styles.featureRow}>
                          <IconCheck size={17} color={GOLD} />
                          <Text style={styles.featureText}>{f}</Text>
                        </View>
                      ))}
                    </View>

                    <Pressable
                      style={[styles.planCta, highlighted && styles.planCtaHighlighted]}
                      onPress={() => handleSubmit(item.value)}
                      disabled={busy}
                    >
                      {isBuying ? (
                        <ActivityIndicator size="small" color={highlighted ? DARK : GOLD} />
                      ) : (
                        <Text style={[styles.planCtaText, highlighted && styles.planCtaTextHighlighted]}>Bliv medlem</Text>
                      )}
                    </Pressable>
                  </View>
                );
              })
            )}
          </View>

          <Text style={styles.finePrint}>Prisen trækkes automatisk og kan opsiges når som helst. Køb gennemføres efter valg af betaling.</Text>

          <View style={styles.footerLinks}>
            {/* App Store review requires a restore path; the site has nothing to restore. */}
            {isIOS && (
              <>
                <Pressable onPress={restorePurchases}>
                  <Text style={styles.footerLink}>Gendan køb</Text>
                </Pressable>
                <View style={styles.footerDot} />
              </>
            )}
            <Pressable onPress={() => router.push("/betingelser")}>
              <Text style={styles.footerLink}>Betingelser</Text>
            </Pressable>
            <View style={styles.footerDot} />
            <Pressable onPress={() => router.push("/privatlivspolitik")}>
              <Text style={styles.footerLink}>Privatlivspolitik</Text>
            </Pressable>
          </View>
        </View>
      </ScrollView>

      {!busy && (
        <Pressable style={[styles.close, { top: insets.top + 12 }]} onPress={dismiss} accessibilityRole="button" accessibilityLabel="Luk">
          <IconX size={20} color={CLOUD} />
        </Pressable>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: DARK },
  pageContent: { flexGrow: 1, paddingHorizontal: 20 },
  inner: { width: "100%", maxWidth: 520, alignSelf: "center" },

  close: {
    position: "absolute",
    right: 16,
    width: 38,
    height: 38,
    borderRadius: 19,
    borderWidth: 1,
    borderColor: BORDER,
    backgroundColor: PANEL,
    alignItems: "center",
    justifyContent: "center",
    zIndex: 10,
  },

  badge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 7,
    alignSelf: "center",
    backgroundColor: "rgba(242,201,76,0.12)",
    borderWidth: 1,
    borderColor: "rgba(242,201,76,0.3)",
    borderRadius: 999,
    paddingVertical: 6,
    paddingHorizontal: 14,
    marginBottom: 18,
  },
  badgeText: { fontFamily: "InterBold", fontSize: 11, letterSpacing: 1.4, color: GOLD },

  h1: { fontFamily: "Anton", fontSize: 38, color: CLOUD, textAlign: "center", marginBottom: 12 },
  subtitle: {
    fontFamily: "Inter",
    fontSize: 14.5,
    lineHeight: 22,
    color: GRAY,
    textAlign: "center",
    marginBottom: 28,
    maxWidth: 420,
    alignSelf: "center",
  },

  plansRow: { gap: 20 },
  planCard: {
    backgroundColor: PANEL,
    borderWidth: 1,
    borderColor: BORDER,
    borderRadius: 18,
    padding: 24,
  },
  planCardHighlighted: { borderColor: GOLD },
  titleRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 12, flexWrap: "wrap" },
  planTitle: { fontFamily: "Anton", fontSize: 22, color: CLOUD },
  ribbon: { backgroundColor: GOLD, borderRadius: 999, paddingVertical: 5, paddingHorizontal: 12 },
  ribbonText: { fontFamily: "InterSemiBold", fontSize: 11, color: DARK },

  priceRow: { flexDirection: "row", alignItems: "baseline", gap: 8, marginTop: 12 },
  planPrice: { fontFamily: "Anton", fontSize: 40, color: CLOUD },
  priceUnit: { fontFamily: "Inter", fontSize: 14, color: GRAY },
  planTotal: { fontFamily: "Inter", fontSize: 12.5, color: GRAY, marginTop: 6 },

  features: { gap: 12, marginTop: 22 },
  featureRow: { flexDirection: "row", alignItems: "flex-start", gap: 10 },
  featureText: { flex: 1, fontFamily: "Inter", fontSize: 13.5, lineHeight: 20, color: CLOUD },

  planCta: {
    marginTop: 26,
    borderRadius: 12,
    paddingVertical: 15,
    alignItems: "center",
    justifyContent: "center",
    minHeight: 50,
    backgroundColor: "rgba(242,201,76,0.1)",
    borderWidth: 1,
    borderColor: "rgba(242,201,76,0.35)",
  },
  planCtaHighlighted: { backgroundColor: GOLD, borderColor: GOLD },
  planCtaText: { fontFamily: "InterSemiBold", fontSize: 14.5, color: GOLD, letterSpacing: 0.3 },
  planCtaTextHighlighted: { color: DARK },

  finePrint: {
    fontFamily: "Inter",
    fontSize: 12,
    lineHeight: 18,
    color: GRAY,
    textAlign: "center",
    marginTop: 22,
    maxWidth: 420,
    alignSelf: "center",
  },

  footerLinks: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 12, marginTop: 22, flexWrap: "wrap" },
  footerLink: { fontFamily: "InterSemiBold", fontSize: 13, color: GRAY, textDecorationLine: "underline" },
  footerDot: { width: 3, height: 3, borderRadius: 2, backgroundColor: "rgba(255,255,255,0.25)" },

  skeleton: { backgroundColor: "rgba(255,255,255,0.06)", borderRadius: 8 },
});
