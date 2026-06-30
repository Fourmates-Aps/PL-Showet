import { useEntitlements } from "@/api/subscription";
import { BottomOverlay } from "@/components/BottomOverlay";
import { Button } from "@/components/Button";
import { List } from "@/components/list/List";
import { ListItemProps } from "@/components/list/ListItem";
import { Screen } from "@/components/Screen";
import { PressableText } from "@/components/text/PressableText";
import { Text } from "@/components/text/Text";
import { showToast } from "@/components/Toast";
import { useCancelLegacySubscription } from "@/api/subscription";
import { hasActiveSubscription } from "@/services/subscription/hasActiveSubscription";
import { track } from "@/tracking";
import { router } from "expo-router";

const ITEMS: ListItemProps[] = [
  { id: "1", title: "Ingen lodtrækning om trøjer" },
  { id: "2", title: "Ingen lodtrækning om rejser" },
  { id: "3", title: "Ingen Fixtures notifikationer" },
  { id: "4", title: "Ingen ændring af Fixtures-bud frem til kampstart" },
  { id: "5", title: "Du kan ikke se andre brugeres Fixtures-bud" },
  { id: "6", title: "Du kan ikke se andre brugeres Fixtures-stats" },
  { id: "7", title: "Du kan ikke oprette flere venneligaer" },
  { id: "8", title: "Du er ikke sikret den samme pris i fremtiden" },
] as const;

export default function CancelConfirm() {
  const { data: entitlements } = useEntitlements();
  const hasInAppPurchaseSubscription = hasActiveSubscription(entitlements);

  const handleKeepSubscription = () => {
    track("SUBSCRIPTION_CANCEL_ABORT", {});
    router.dismissAll();
    router.dismissAll();
  };

  const { mutateAsync: cancelSubscription } = useCancelLegacySubscription();

  const handleConfirm = async () => {
    if (hasInAppPurchaseSubscription) {
      router.push("/offboarding/native");
      return;
    }

    try {
      await cancelSubscription();
      track("SUBSCRIPTION_CANCEL_SUCCESS", {});
      router.push("/offboarding/success");
    } catch (error) {
      showToast({ text: "Der opstod en fejl", status: "error" });
      console.error(error);
    }
  };

  return (
    <Screen>
      <Text variant="h3" align="center">
        Er du sikker på at du vil afmelde abonnementet?
      </Text>

      <Text variant="body">Du kan til hver en tid afmelde dit medlemskab.</Text>
      <Text variant="body">Når du bekræfter, stopper dit abonnement ved udgangen af din nuværende betalingsperiode.</Text>
      <Text variant="body">Det betyder:</Text>

      <List items={ITEMS} icon="AlertSquareRounded" />

      <BottomOverlay>
        <Button onPress={handleConfirm}>Bekræft afmelding</Button>

        <PressableText align="center" onPress={handleKeepSubscription}>
          Behold abonnement
        </PressableText>
      </BottomOverlay>
    </Screen>
  );
}
