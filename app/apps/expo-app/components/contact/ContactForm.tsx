import { useUserProfileId } from "@/api/profile";
import { BottomOverlay } from "@/components/BottomOverlay";
import { Button } from "@/components/Button";
import { Textarea } from "@/components/input/Textarea";
import { useForm } from "@/components/input/useForm";
import { RadioGroup } from "@/components/radioGroup/RadioGroup";
import { RadioGroupVariant } from "@/components/radioGroup/types";
import { Text } from "@/components/text/Text";
import { showToast } from "@/components/Toast";
import { log } from "@/logging";
import { supabase } from "@/supabase/client"; // eslint-disable-line no-restricted-imports
import { Enums } from "auth/supabase/database.types";
import { ReactNode, useState } from "react";
import { StyleSheet } from "react-native-unistyles";
import { Screen } from "../Screen";

type SupportType = Enums<"SupportType">;

interface ContactFormProps {
  onSuccess: () => void;
  initialType?: SupportType;
  displayTypeOptions?: boolean;
  messagePrefix?: string;
  children?: ReactNode;
}

export function ContactForm({ onSuccess, initialType, displayTypeOptions = true, children, messagePrefix = "" }: ContactFormProps) {
  const userId = useUserProfileId();
  const [isLoading, setIsLoading] = useState(false);

  const form = useForm({
    inputs: [
      {
        type: "select",
        name: "type",
        required: true,
        options: ["general", "technical"] as SupportType[],
        initialValue: initialType || "general",
      },
      {
        type: "textarea",
        name: "message",
        required: true,
      },
    ],
    onSubmit: async (values) => {
      const message = values.message.value;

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
            message: messagePrefix + message.trim(),
            type: values.type.value,
          },
        });

        if (error) {
          if (error.message.includes("Rate limit")) {
            showToast({
              text: "Du kan kun sende 3 beskeder inden for 24 timer",
              status: "error",
            });
          } else {
            throw error;
          }
          return;
        }

        showToast({ text: "Besked sendt", status: "success" });

        onSuccess();
      } catch (error) {
        console.error(error);
        log(error);
        showToast({ text: "Kunne ikke sende besked", status: "error" });
      } finally {
        setIsLoading(false);
      }
    },
  });

  return (
    <Screen variant="modal">
      {children}

      {displayTypeOptions && (
        <>
          <Text variant="bold" style={styles.label}>
            Hvad drejer det sig om?
          </Text>
          <RadioGroup
            items={[
              {
                value: "general",
                title: "Spørgsmål og feedback til PL Showet",
              },
              {
                value: "technical",
                title: "Tekniske problemer",
              },
            ]}
            value={form.field.type.value}
            variant={RadioGroupVariant.Vertical}
            onSelect={form.field.type.onChangeValue}
          />
        </>
      )}
      <Textarea {...form.field.message} label="Besked" placeholder="Skriv din besked her..." style={styles.textarea} />

      <BottomOverlay>
        <Button onPress={form.handleSubmit} loading={isLoading}>
          Send besked
        </Button>
      </BottomOverlay>
    </Screen>
  );
}

const styles = StyleSheet.create((theme) => ({
  label: {
    marginVertical: theme.spacing.form.label.marginVertical,
  },
  textarea: {
    marginTop: theme.spacing.core[100],
  },
}));
