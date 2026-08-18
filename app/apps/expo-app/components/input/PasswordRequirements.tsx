import { View } from "react-native";
import { StyleSheet } from "react-native-unistyles";
import { Icon } from "../icon/Icon";
import { Text } from "../text/Text";
import { passwordRequirements } from "./validations";

interface PasswordRequirementsProps {
  value: string;
}

/**
 * Live checklist under a new-password field.
 *
 * The submit button stays disabled until the password passes, and previously
 * nothing on screen said why: errors only surfaced on blur, and yup reported
 * just the first failing rule. People retyped blindly and gave up.
 *
 * Every rule is listed from the moment the field is focused, and each ticks off
 * as it is met. The list comes from `passwordRequirements`, the same data the
 * validator uses, so it cannot drift from what actually blocks submission.
 */
export const PasswordRequirements = ({ value }: PasswordRequirementsProps) => (
  <View style={styles.container}>
    {passwordRequirements.map((requirement) => {
      const met = requirement.test(value);

      return (
        <View key={requirement.id} style={styles.row}>
          {/* A hollow circle rather than a cross: an unmet rule is something
              still to do, not an error the user has made. */}
          <Icon name={met ? "Check" : "Circle"} size="xs" color={met ? "success" : "tertiary"} strokeWidth={met ? 2.4 : 1.6} />
          <Text variant="body" color={met ? "success" : "tertiary"} style={styles.label}>
            {requirement.label}
          </Text>
        </View>
      );
    })}
  </View>
);

const styles = StyleSheet.create((theme) => ({
  container: {
    marginTop: theme.spacing.form.label.marginVertical,
    gap: theme.spacing.core["25"],
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: theme.spacing.core["50"],
  },
  label: {
    fontSize: theme.font.size[3],
  },
}));
