import { Screen } from "@/components/Screen";
import { Text } from "@/components/text/Text";

export default function CancelNative() {
  return (
    <Screen>
      <Text variant="h3" align="center">
        Du skal afmelde i appen
      </Text>

      <Text variant="body">Da du har oprettet betalingen i appen, skal du også bruge appen til at afmelde.</Text>
    </Screen>
  );
}
