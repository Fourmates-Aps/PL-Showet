import { useState } from "react";
// eslint-disable-next-line no-restricted-imports -- matches the site's screens, which style RN primitives directly.
import { KeyboardAvoidingView, Platform, Text, TextInput } from "react-native";
import { StyleSheet } from "react-native-unistyles";
import { router, useLocalSearchParams } from "expo-router";
import { useUserProfileId } from "@/api/profile";
import { BORDER, CLOUD, GRAY, OffboardingLayout, PANEL } from "@/components/offboarding/OffboardingLayout";
import { showToast } from "@/components/Toast";
import { log } from "@/logging";
import { supabase } from "@/supabase/client"; // eslint-disable-line no-restricted-imports

/**
 * Native twin of `offboarding/explain.tsx` — the optional "tell us more" step.
 *
 * It was the shared `ContactForm`; this is the same single field in the site's
 * styling. The submit is byte-for-byte the same behaviour: the same
 * `contact-support` function, the same `Jeg vil gerne afmelde…` prefix, the same
 * general/technical type derived from the chosen reason, the same rate-limit
 * message, and the same continue to `/offboarding/confirm` on success. No skip
 * action was added — the step has always required a message to move on.
 */

type CancellationReason = "too_expensive" | "no_need" | "missing_features" | "technical_issues" | "other";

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
  const userId = useUserProfileId();
  const [message, setMessage] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  const title = (reason && REASON_TITLE[reason]) ?? "Fortæl os hvorfor";
  const content = reason ? REASON_CONTENT[reason] : undefined;

  const handleSubmit = async () => {
    if (!userId) {
      showToast({ text: "Du skal være logget ind", status: "error" });
      return;
    }
    if (!message.trim()) {
      showToast({ text: "Skriv venligst en besked", status: "error" });
      return;
    }

    setIsLoading(true);
    try {
      const { error } = await supabase.functions.invoke("contact-support", {
        body: {
          message: MESSAGE_PREFIX + message.trim(),
          type: reason === "technical_issues" ? "technical" : "general",
        },
      });

      if (error) {
        if (error.message.includes("Rate limit")) {
          showToast({ text: "Du kan kun sende 3 beskeder inden for 24 timer", status: "error" });
        } else {
          throw error;
        }
        return;
      }

      showToast({ text: "Besked sendt", status: "success" });
      router.push("/offboarding/confirm");
    } catch (error) {
      log(error);
      showToast({ text: "Kunne ikke sende besked", status: "error" });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView style={styles.fill} behavior={Platform.select({ ios: "padding", default: undefined })}>
      <OffboardingLayout title={title} subtitle={content} primaryLabel="Send besked" onPrimary={handleSubmit} primaryLoading={isLoading}>
        <Text style={styles.label}>BESKED</Text>
        <TextInput
          value={message}
          onChangeText={setMessage}
          placeholder="Skriv din besked her…"
          placeholderTextColor={GRAY}
          style={styles.textarea}
          multiline
          numberOfLines={6}
          textAlignVertical="top"
        />
      </OffboardingLayout>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  label: { fontFamily: "InterSemiBold", fontSize: 11, letterSpacing: 1.2, color: GRAY, marginBottom: 10 },
  textarea: {
    backgroundColor: PANEL,
    borderWidth: 1,
    borderColor: BORDER,
    borderRadius: 14,
    padding: 16,
    minHeight: 150,
    fontFamily: "Inter",
    fontSize: 15,
    color: CLOUD,
  },
});
