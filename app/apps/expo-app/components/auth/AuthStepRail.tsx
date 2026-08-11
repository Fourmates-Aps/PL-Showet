import { Fragment } from "react";
import { View } from "react-native";
import { StyleSheet } from "react-native-unistyles";
// eslint-disable-next-line no-restricted-imports
import { Text } from "react-native";
import { Icon } from "@/components/icon/Icon";

/**
 * Two-step rail for the email-first login: the form genuinely advances from
 * "Email" to "Adgangskode" once the address is recognised, so the sequence is
 * real information, not decoration. Completed steps show a gold check, the
 * current step a filled gold marker. Laid out as inline chips joined by a short
 * connector so it stays compact and predictable at any width. Native + web.
 */
const STEPS = ["Email", "Adgangskode"] as const;

type StepState = "done" | "active" | "todo";

interface AuthStepRailProps {
  /** Index of the current step (0 = email, 1 = password). */
  active: number;
}

export const AuthStepRail = ({ active }: AuthStepRailProps) => (
  <View style={styles.container}>
    {STEPS.map((label, index) => {
      const state: StepState = index < active ? "done" : index === active ? "active" : "todo";
      const filled = state !== "todo";

      return (
        <Fragment key={label}>
          {index > 0 && <View style={[styles.connector, index <= active && styles.connectorActive]} />}

          <View style={styles.step}>
            <View style={[styles.dot, filled && styles.dotFilled]}>
              {state === "done" ? (
                <Icon name="Check" size="xxs" color="onAccent" strokeWidth={2.6} />
              ) : (
                <Text style={[styles.num, state === "active" && styles.numActive]}>{index + 1}</Text>
              )}
            </View>
            <Text style={[styles.label, filled && styles.labelActive]}>{label}</Text>
          </View>
        </Fragment>
      );
    })}
  </View>
);

const DOT = 24;

const styles = StyleSheet.create((theme) => ({
  container: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: theme.spacing.core[250],
  },
  step: {
    flexDirection: "row",
    alignItems: "center",
  },
  dot: {
    width: DOT,
    height: DOT,
    borderRadius: DOT / 2,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1.5,
    borderColor: theme.color.background.elevated,
    backgroundColor: "transparent",
    marginRight: theme.spacing.core[50],
  },
  dotFilled: {
    borderColor: theme.color.foreground.secondary,
    backgroundColor: theme.color.foreground.secondary,
  },
  num: {
    fontFamily: theme.font.family.InterSemiBold,
    fontSize: 12,
    color: theme.color.foreground.tertiary,
  },
  numActive: {
    color: theme.color.foreground.onAccent,
  },
  label: {
    fontFamily: theme.font.family.InterSemiBold,
    fontSize: 12,
    letterSpacing: 0.4,
    textTransform: "uppercase",
    color: theme.color.foreground.tertiary,
  },
  labelActive: {
    color: theme.color.foreground.primary,
  },
  connector: {
    width: 28,
    height: 2,
    borderRadius: 2,
    marginHorizontal: theme.spacing.core[75],
    backgroundColor: theme.color.background.elevated,
  },
  connectorActive: {
    backgroundColor: theme.color.foreground.secondary,
  },
}));
