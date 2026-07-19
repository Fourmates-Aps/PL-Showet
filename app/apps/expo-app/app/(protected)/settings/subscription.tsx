import {
  useActiveEntitlement,
  useEntitlements,
  useLegacySubscription,
  useResumeLegacySubscription,
  useSubscriptionManagementUrl,
} from "@/api/subscription";
import { BottomOverlay } from "@/components/BottomOverlay";
import { Button } from "@/components/Button";
import { LoadingPrimaryLarge } from "@/components/Loading";
import { Screen } from "@/components/Screen";
import { PressableText } from "@/components/text/PressableText";
import { Text } from "@/components/text/Text";
import { showToast } from "@/components/Toast";
import { log } from "@/logging";
import { hasActiveSubscription } from "@/services/subscription/hasActiveSubscription";
import { syncCustomerInfo } from "@/services/subscription/syncCustomerInfo";
import { useSubscribe } from "@/services/subscription/useSubscribe";
import { subscriptionStateName } from "@/types/Subscription";
import { router, useFocusEffect } from "expo-router";
import { useCallback } from "react";
import { Linking } from "react-native";
import { StyleSheet } from "react-native-unistyles";

const ReepaySubscription = () => {
  const subscribe = useSubscribe();
  const { data, error, isLoading } = useLegacySubscription();
  const { mutate: resumeSubscription } = useResumeLegacySubscription();

  if (error) {
    log("Error fetching user subscription", { error });
  }

  if (isLoading) {
    return (
      <Screen variant="bare" center scrollEnabled={false}>
        <LoadingPrimaryLarge />
      </Screen>
    );
  }

  if (!data) return null;

  const handleCancel = () => {
    router.push("/offboarding");
  };

  const handleResume = () => {
    resumeSubscription(undefined, {
      onSuccess: () => showToast({ text: "Yay! Vi er glade for at have dig med igen!", status: "success" }),
      onError: () => showToast({ text: "Der opstod en fejl", status: "error" }),
    });
  };

  if (data.state !== "active") {
    return (
      <Screen>
        <BottomOverlay>
          <Button onPress={() => subscribe({ source: "reepay_subscription" })} variant="primary">
            Bliv medlem
          </Button>
        </BottomOverlay>
      </Screen>
    );
  }

  return (
    <Screen variant="modal">
      {data.start_date && (
        <>
          <Text variant="bold" style={styles.label}>
            Abonnement oprettet
          </Text>
          <Text>{new Date(data.start_date).toLocaleDateString()}</Text>
        </>
      )}

      {data.next_period_start_date && (
        <>
          <Text variant="bold" style={styles.label}>
            {(data as any).renewing ? "Næste fornyelse" : "Udløber den"}
          </Text>
          <Text>{new Date(data.next_period_start_date).toLocaleDateString()}</Text>
        </>
      )}

      <Text variant="bold" style={styles.label}>
        Status
      </Text>
      {(data as any).renewing ? (
        <Text>{subscriptionStateName[data.state as keyof typeof subscriptionStateName] ?? data.state}</Text>
      ) : (
        <Text>Aktivt medlemskab indtil udløb</Text>
      )}

      <BottomOverlay>
        <PressableText align="center" variant="bold" onPress={() => subscribe({ source: "reepay_subscription" })} style={styles.updateButton}>
          Opdater betalingsmetode
        </PressableText>

        {data.state === "active" && (data as any).renewing && (
          <PressableText align="center" variant="bold" onPress={handleCancel}>
            Opsig abonnement
          </PressableText>
        )}

        {data.state === "active" && !(data as any).renewing && (
          <PressableText align="center" variant="bold" onPress={handleResume}>
            Genoptag abonnement
          </PressableText>
        )}
      </BottomOverlay>
    </Screen>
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
    <Screen variant="modal">
      {!!activeEntitlement && (
        <>
          <Text variant="bold" style={styles.label}>
            Abonnement oprettet
          </Text>
          <Text>{new Date(activeEntitlement.originalPurchaseDate).toLocaleDateString()}</Text>

          {!!activeEntitlement.expirationDate && (
            <>
              <Text variant="bold" style={styles.label}>
                {activeEntitlement.willRenew ? "Næste fornyelse" : "Udløber den"}
              </Text>
              <Text>{new Date(activeEntitlement.expirationDate).toLocaleDateString()}</Text>
            </>
          )}
        </>
      )}

      <Text variant="bold" style={styles.label}>
        Status
      </Text>
      <Text>
        {activeEntitlement?.isActive
          ? activeEntitlement.willRenew
            ? "Aktivt medlemskab"
            : "Aktivt medlemskab indtil udløb"
          : "Inaktivt medlemskab"}
      </Text>

      <BottomOverlay>
        {activeEntitlement ? (
          <PressableText align="center" variant="bold" onPress={handlePressManagement}>
            Justér abonnement
          </PressableText>
        ) : (
          <Button onPress={() => router.push("/member")} variant="primary">
            Bliv medlem
          </Button>
        )}
      </BottomOverlay>
    </Screen>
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

const styles = StyleSheet.create((theme) => ({
  label: {
    marginTop: theme.spacing.core[100],
  },
  updateButton: {
    marginTop: theme.spacing.core[100],
    marginBottom: theme.spacing.core[100],
  },
}));
