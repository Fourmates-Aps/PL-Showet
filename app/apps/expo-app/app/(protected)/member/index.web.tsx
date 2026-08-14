import { useState } from "react";
// eslint-disable-next-line no-restricted-imports -- web paywall uses RN primitives directly (matches sibling web dashboard screens).
import { ActivityIndicator, Linking, Pressable, ScrollView, Text, useWindowDimensions, View } from "react-native";
import { StyleSheet } from "react-native-unistyles";
import { router } from "expo-router";
import { useInterval } from "usehooks-ts";
import { IconCheck, IconShieldCheck, IconX } from "@tabler/icons-react-native";
import { useUserProfileId } from "@/api/profile";
import { useCancelLegacySubscription } from "@/api/subscription";
import { initializePurchases } from "@/services/subscription/initialize";
import { hasActiveSubscription } from "@/services/subscription/hasActiveSubscription";
import { purchasePackage } from "@/services/subscription/purchasePackage";
import { usePackages } from "@/services/subscription/usePackages";
import { showToast } from "@/components/Toast";
import { log } from "@/logging";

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
  else router.replace("/" as any);
};

const PlanSkeleton = () => (
  <View style={styles.planCard}>
    <View style={[styles.skeleton, { width: "40%", height: 16 }]} />
    <View style={[styles.skeleton, { width: "60%", height: 34, marginTop: 14 }]} />
    <View style={[styles.skeleton, { width: "35%", height: 12, marginTop: 10 }]} />
    <View style={[styles.skeleton, { width: "100%", height: 44, marginTop: 26 }]} />
  </View>
);

function WebPaywall() {
  const { packages, items, isFetchingPackages } = usePackages();
  const { mutateAsync: cancelLegacySubscription } = useCancelLegacySubscription();
  const { width } = useWindowDimensions();
  const isDesktop = width >= 760;
  const [buying, setBuying] = useState<string | null>(null);

  const handleBuy = async (value: string) => {
    const pkg = packages?.find((p) => p.identifier === value);
    if (!pkg) {
      showToast({ text: "Der opstod en fejl ved køb af medlemskab", status: "error" });
      return;
    }

    setBuying(value);
    try {
      // On web the checkout redirects away, so close the paywall route first.
      router.dismissAll();
      const { customerInfo } = await purchasePackage(pkg);

      if (hasActiveSubscription(customerInfo.entitlements)) {
        try {
          await cancelLegacySubscription();
        } catch (error) {
          log("Unable to cancel legacy subscription", { error });
        }
        router.push("/member/success");
      }
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : "";
      if (message === "Purchase was cancelled") {
        if (typeof location !== "undefined") location.reload();
        return;
      }
      showToast({ text: "Det var ikke muligt at gennemføre købet. Skriv til info@plshowet.dk", status: "error", visibilityTime: 8000 });
      log("Error purchasing package", { error });
    } finally {
      setBuying(null);
    }
  };

  const showSkeleton = isFetchingPackages || !packages;

  return (
    <ScrollView style={styles.page} contentContainerStyle={styles.pageContent}>
      <Pressable style={styles.close} onPress={dismiss} aria-label="Luk">
        <IconX size={20} color={CLOUD} />
      </Pressable>

      <View style={[styles.inner, isDesktop && styles.innerDesktop]}>
        <View style={styles.badge}>
          <IconShieldCheck size={14} color={GOLD} />
          <Text style={styles.badgeText}>PL KLUBBEN</Text>
        </View>
        <Text style={[styles.h1, isDesktop && styles.h1Desktop]}>Bliv medlem</Text>
        <Text style={styles.subtitle}>Lås op for alt indhold og en lang række fordele & rabatter!</Text>

        {/* Plans */}
        <View style={[styles.plansRow, isDesktop && styles.plansRowDesktop]}>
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
                    <Text style={styles.planPrice}>{item.extra}</Text>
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
                    onPress={() => handleBuy(item.value)}
                    disabled={!!buying}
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

        <Text style={styles.finePrint}>
          Prisen trækkes automatisk og kan opsiges når som helst. Køb gennemføres efter valg af betaling.
        </Text>

        <View style={styles.footerLinks}>
          <Pressable onPress={() => Linking.openURL("https://plshowet.dk/betingelser/")}>
            <Text style={styles.footerLink}>Betingelser</Text>
          </Pressable>
          <View style={styles.footerDot} />
          <Pressable onPress={() => Linking.openURL("https://plshowet.dk/privatlivspolitik/")}>
            <Text style={styles.footerLink}>Privatlivspolitik</Text>
          </Pressable>
        </View>
      </View>
    </ScrollView>
  );
}

export default function BecomeMemberWeb() {
  const [isConfigured, setIsConfigured] = useState(false);
  const userProfileId = useUserProfileId();

  useInterval(
    async () => {
      if (isConfigured || !userProfileId) return;
      // Await the bind/switch so RevenueCat is guaranteed to point at the
      // CURRENT user before the purchase UI is shown (avoids buying against a
      // still-in-flight user switch).
      await initializePurchases(userProfileId);
      setIsConfigured(true);
    },
    isConfigured ? null : 500,
  );

  if (!isConfigured) {
    return (
      <View style={styles.loadingPage}>
        <Pressable style={styles.close} onPress={dismiss} aria-label="Luk">
          <IconX size={20} color={CLOUD} />
        </Pressable>
        <ActivityIndicator size="large" color={GOLD} />
      </View>
    );
  }

  return <WebPaywall />;
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: DARK },
  pageContent: { flexGrow: 1, paddingVertical: 56, paddingHorizontal: 20 },
  loadingPage: { flex: 1, backgroundColor: DARK, alignItems: "center", justifyContent: "center" },

  close: {
    position: "absolute",
    top: 18,
    right: 18,
    zIndex: 10,
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: PANEL,
    borderWidth: 1,
    borderColor: BORDER,
    alignItems: "center",
    justifyContent: "center",
    _web: { cursor: "pointer" as any },
  },

  inner: { alignItems: "center", _web: { maxWidth: 860, marginHorizontal: "auto" as any, width: "100%" } },
  innerDesktop: {},

  badge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: "rgba(242,201,76,0.12)",
    borderRadius: 999,
    paddingVertical: 6,
    paddingHorizontal: 12,
    marginBottom: 16,
  },
  badgeText: { fontFamily: "InterSemiBold", fontSize: 11, letterSpacing: 1.5, color: GOLD },
  h1: { fontFamily: "Anton", fontSize: 36, color: CLOUD, textAlign: "center", marginBottom: 10 },
  h1Desktop: { fontSize: 46 },
  subtitle: { fontFamily: "Inter", fontSize: 15, color: GRAY, textAlign: "center", lineHeight: 23, maxWidth: 460, marginBottom: 32 },

  // Benefits
  benefits: { gap: 12, marginBottom: 34, alignSelf: "stretch", _web: { maxWidth: 460, marginHorizontal: "auto" as any } },
  benefitRow: { flexDirection: "row", alignItems: "center", gap: 12 },
  benefitCheck: { width: 22, height: 22, borderRadius: 11, backgroundColor: GOLD, alignItems: "center", justifyContent: "center", flexShrink: 0 },
  benefitText: { fontFamily: "Inter", fontSize: 14.5, color: CLOUD, flex: 1 },

  // Plans
  plansRow: { flexDirection: "column", gap: 16, alignSelf: "stretch", marginBottom: 20 },
  plansRowDesktop: { _web: { flexDirection: "row", alignItems: "stretch" } },
  planCard: {
    flex: 1,
    backgroundColor: PANEL,
    borderWidth: 1,
    borderColor: BORDER,
    borderRadius: 16,
    padding: 26,
    position: "relative",
  },
  planCardHighlighted: { borderColor: GOLD, borderWidth: 2 },
  // Title on the left, ribbon pushed right on the same row (aligns both cards).
  titleRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: 12, marginBottom: 8, minHeight: 26 },
  ribbon: { alignSelf: "flex-start", backgroundColor: GOLD, borderRadius: 6, paddingVertical: 5, paddingHorizontal: 10 },
  ribbonText: { fontFamily: "InterSemiBold", fontSize: 10, letterSpacing: 0.4, color: DARK },
  planTitle: { fontFamily: "Anton", fontSize: 22, color: CLOUD },
  priceRow: { flexDirection: "row", alignItems: "flex-end", gap: 6 },
  planPrice: { fontFamily: "Anton", fontSize: 34, color: CLOUD, lineHeight: 38 },
  priceUnit: { fontFamily: "Inter", fontSize: 14, color: "rgba(250,249,251,0.5)", marginBottom: 5 },
  planTotal: { fontFamily: "Inter", fontSize: 13, color: GRAY, marginTop: 6 },
  // Per-card feature list (mirrors the priser page). flexGrow pushes the CTA to
  // the bottom so both cards' buttons align even when their heights differ.
  features: { gap: 12, marginTop: 22, marginBottom: 24, flexGrow: 1 },
  featureRow: { flexDirection: "row", alignItems: "center", gap: 10 },
  featureText: { fontFamily: "Inter", fontSize: 14, color: "rgba(250,249,251,0.7)", flex: 1 },
  planCta: {
    backgroundColor: "rgba(242,201,76,0.14)",
    borderWidth: 1,
    borderColor: "rgba(242,201,76,0.4)",
    borderRadius: 12,
    paddingVertical: 14,
    alignItems: "center",
    justifyContent: "center",
    minHeight: 50,
    marginTop: 24,
    _web: { cursor: "pointer" as any },
  },
  planCtaHighlighted: { backgroundColor: GOLD, borderColor: GOLD },
  planCtaText: { fontFamily: "InterSemiBold", fontSize: 14, letterSpacing: 0.3, color: GOLD },
  planCtaTextHighlighted: { color: DARK },

  finePrint: { fontFamily: "Inter", fontSize: 12, color: "rgba(250,249,251,0.4)", textAlign: "center", maxWidth: 460, marginBottom: 20 },
  footerLinks: { flexDirection: "row", alignItems: "center", gap: 12 },
  footerLink: { fontFamily: "InterSemiBold", fontSize: 12, color: GRAY, textDecorationLine: "underline" },
  footerDot: { width: 3, height: 3, borderRadius: 2, backgroundColor: "rgba(255,255,255,0.25)" },

  skeleton: { borderRadius: 8, backgroundColor: "rgba(255,255,255,0.06)" },
});
