import { BottomOverlay } from "@/components/BottomOverlay";
import { Button } from "@/components/Button";
import { ParallaxScrollView } from "@/components/ParallaxScrollView";
import { RadioGroup } from "@/components/radioGroup/RadioGroup";
import { RadioGroupVariant } from "@/components/radioGroup/types";
import { Row } from "@/components/Row";
import { PressableText } from "@/components/text/PressableText";
import { Text } from "@/components/text/Text";
import { showToast } from "@/components/Toast";
import { log } from "@/logging";
import { hasActiveSubscription } from "@/services/subscription/hasActiveSubscription";
import { purchasePackage } from "@/services/subscription/purchasePackage";
import { usePackages } from "@/services/subscription/usePackages";
import { page } from "@/theme/dimension/page";
import { spacing } from "@/theme/spacing";
import { isIOS, isWeb } from "@/utils/isIOS";
import { wait } from "@/utils/wait";
import { router } from "expo-router";
import { useState } from "react";
import { ActivityIndicator, View } from "react-native";
import { StyleSheet, withUnistyles } from "react-native-unistyles";
import { List } from "../list/List";
import { restorePurchases } from "@/services/subscription/restorePurchases";
import { useCancelLegacySubscription } from "@/api/subscription";

export const Loading = withUnistyles(ActivityIndicator, (theme) => ({
  color: theme.color.foreground.primary,
  size: "large",
}));

type PaywallProps = {
  image: string;
  title: string;
};

export function Paywall({ image, title }: PaywallProps) {
  const { packages, selectedPackage, setSelectedPackage, isFetchingPackages, items } = usePackages();
  const [isLoading, setIsLoading] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const { mutateAsync: cancelLegacySubscription } = useCancelLegacySubscription();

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

  const handleSubmit = async () => {
    beginLoading();

    try {
      const pkg = packages?.find(({ identifier }) => identifier === selectedPackage);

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
    }
  };

  const handleTerms = () => {
    router.push(isIOS ? "https://plshowet.dk/betingelser/" : "https://plshowet.dk/terms.php");
  };

  const handlePrivacyPolicy = () => {
    router.push("https://plshowet.dk/privatlivspolitik/");
  };

  return (
    <ParallaxScrollView height={page.width * 0.6} image={image} fullscreen displayCloseButton={!isLoading}>
      <Text variant="h2" align="center">
        {title}
      </Text>

      <List
        items={[
          { id: "exclusive-content", title: "Få adgang til eksklusivt indhold" },
          { id: "win-prizes", title: "Vind fodboldtrøjer og rejser" },
          { id: "fixtures-features", title: "Flere funktioner i Fixtures" },
        ]}
        icon="PLKlubben"
        style={{ gap: spacing.core[75] }}
      />

      {packages && (
        <View>
          <RadioGroup variant={RadioGroupVariant.Vertical} items={items} onSelect={setSelectedPackage} value={selectedPackage} />

          {(isSubmitting || isFetchingPackages) && (
            <View style={styles.loadingContainer}>
              <Loading />
            </View>
          )}
        </View>
      )}

      <BottomOverlay>
        <Button variant="secondary" loading={isLoading} onPress={handleSubmit} style={styles.button}>
          Bliv medlem
        </Button>

        <Row style={styles.footer}>
          {isIOS && (
            <PressableText size={3} variant="bold" color="dimmed" onPress={restorePurchases}>
              Gendan køb
            </PressableText>
          )}
          <PressableText size={3} variant="bold" color="dimmed" onPress={handleTerms}>
            Betingelser
          </PressableText>

          <PressableText size={3} variant="bold" color="dimmed" onPress={handlePrivacyPolicy}>
            Privatlivspolitik
          </PressableText>
        </Row>
      </BottomOverlay>
    </ParallaxScrollView>
  );
}

const styles = StyleSheet.create((theme) => ({
  footer: {
    justifyContent: "space-around",
    marginTop: spacing.core[25],

    _web: {
      justifyContent: "center",
      gap: spacing.core[100],
    },
  },
  loadingContainer: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: theme.color.background.primary,
    alignItems: "center",
    justifyContent: "center",
  },
  button: {
    _web: {
      marginTop: theme.spacing.core[200],
    },
  },
}));
