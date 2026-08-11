// eslint-disable-next-line no-restricted-imports -- web settings pages use RN primitives directly.
import { ActivityIndicator, Pressable, Text } from "react-native";
import { StyleSheet } from "react-native-unistyles";

const DARK = "#0E0A16";
const GOLD = "#F2C94C";

/** Gold primary submit for the web settings forms — matches the dashboard action colour. */
export function SettingsSubmit({
  label,
  onPress,
  loading,
  disabled,
}: {
  label: string;
  onPress: () => void;
  loading?: boolean;
  disabled?: boolean;
}) {
  const isDisabled = !!disabled || !!loading;
  return (
    <Pressable style={[styles.btn, isDisabled && styles.disabled]} onPress={onPress} disabled={isDisabled}>
      {loading ? <ActivityIndicator size="small" color={DARK} /> : <Text style={styles.text}>{label}</Text>}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  btn: {
    backgroundColor: GOLD,
    borderRadius: 12,
    paddingVertical: 15,
    alignItems: "center",
    justifyContent: "center",
    minHeight: 50,
    _web: { cursor: "pointer" as any },
  },
  disabled: { opacity: 0.5 },
  text: { fontFamily: "InterSemiBold", fontSize: 14, color: DARK, letterSpacing: 0.3 },
});
