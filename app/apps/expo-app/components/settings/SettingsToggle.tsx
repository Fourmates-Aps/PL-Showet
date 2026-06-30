import { Text } from "@/components/text/Text";
import { useSubscribe } from "@/services/subscription/useSubscribe";
import { core } from "@/theme/color/core";
import { useIsMember } from "@/utils/useUserProfile";
import { wait } from "@/utils/wait";
import * as Haptics from "expo-haptics";
import { useEffect, useState } from "react";
import { Switch, View } from "react-native";
import { StyleSheet } from "react-native-unistyles";
import { MembersIcon } from "../MembersIcon";

export interface SettingsToggleProps {
  label: string;
  value: boolean;
  onValueChange: (value: boolean) => void;
  disabled?: boolean;
  premium?: boolean;
}

export function SettingsToggle({ label, value: propsValue, onValueChange, disabled = false, premium = false }: SettingsToggleProps) {
  const isMember = useIsMember();
  const subscribe = useSubscribe();
  const [value, setValue] = useState(propsValue);

  const isRestrictedForPremiunm = premium && !isMember;

  const handleValueChange = async (value: boolean) => {
    if (disabled) return;

    if (isRestrictedForPremiunm) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);

      await wait(200);

      subscribe({ source: "settings" });
      return;
    }

    setValue(value);
    onValueChange(value);
  };

  useEffect(() => {
    setValue(propsValue);
  }, [propsValue]);

  return (
    <View style={styles.container}>
      <View style={styles.content} pointerEvents={disabled ? "none" : "auto"}>
        <Text style={styles.text(disabled)}>{label}</Text>

        {isRestrictedForPremiunm && (
          <View style={styles.premiumContainer}>
            <MembersIcon size="xxs" />
          </View>
        )}

        <View>
          <Switch value={premium && !isMember ? false : value} onValueChange={handleValueChange} disabled={disabled} />
        </View>
      </View>
      <View style={styles.divider} />
    </View>
  );
}

const styles = StyleSheet.create((theme) => ({
  container: {
    width: "100%",
    marginBottom: -1,
  },
  content: {
    height: theme.dimension.profile.itemSize,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: theme.spacing.section.paddingHorizontal,
  },
  text: (disabled: boolean) => ({
    opacity: disabled ? 0.5 : 1,
  }),
  premiumContainer: {
    flex: 1,
    marginHorizontal: theme.spacing.core[50],
    alignItems: "flex-end",
  },
  divider: {
    backgroundColor: core["purple-900"],
    marginHorizontal: theme.spacing.section.paddingHorizontal,
    height: 1,
    boxSizing: "border-box",
  },
}));
