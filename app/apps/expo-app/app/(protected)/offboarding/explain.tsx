import { ContactForm } from "@/components/contact/ContactForm";
import { router, useLocalSearchParams } from "expo-router";
import { CancellationReason } from "./reason";
import { Text } from "@/components/text/Text";
import { spacing } from "@/theme/spacing";
import { View } from "react-native";

const REASON_TITLE: Partial<Record<CancellationReason, string>> = {
  missing_features: "Forbedringer",
  technical_issues: "Tekniske problemer",
  other: "Hvad kan vi gøre bedre?",
};

const REASON_CONTENT: Partial<Record<CancellationReason, string>> = {
  missing_features:
    "Vi arbejder konstant på at forbedre PL Showet. Fortæl os hvilke funktioner du savner, så vi kan gøre oplevelsen endnu bedre.",
  technical_issues: "Vi vil rigtig gerne høre hvad der er gået galt, så vi kan løse problemet og gøre oplevelsen endnu bedre.",
  other: "Vi vil rigtig gerne høre hvorfor du vælger at stoppe dit abonnement, så vi kan forbedre oplevelsen.",
};

const MESSAGE_PREFIX = "Jeg vil gerne afmelde mit abonnement fordi:";

export default function CancelExplain() {
  const { reason } = useLocalSearchParams<{ reason: CancellationReason }>();

  const handleSuccess = () => {
    router.push("/offboarding/confirm");
  };

  const title = reason ? REASON_TITLE[reason] : undefined;
  const content = reason ? REASON_CONTENT[reason] : undefined;

  return (
    <ContactForm
      onSuccess={handleSuccess}
      initialType={reason === "technical_issues" ? "technical" : "general"}
      displayTypeOptions={false}
      messagePrefix={MESSAGE_PREFIX}
    >
      <View style={{ paddingTop: spacing.core[300] }}>
        <Text variant="h3" align="center">
          {title}
        </Text>
        <Text align="center" variant="body">
          {content}
        </Text>
      </View>
    </ContactForm>
  );
}
