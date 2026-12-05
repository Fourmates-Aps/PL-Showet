// eslint-disable-next-line no-restricted-imports -- small primitive, styles RN directly.
import { Pressable } from "react-native";
import { StyleSheet } from "react-native-unistyles";
import { useRouter, usePathname } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { IconArrowLeft } from "@tabler/icons-react-native";

/**
 * Floating back arrow for full-bleed screens that sit OUTSIDE the (tabs) shell
 * (which has its own back arrow in the top bar). Pops the navigation Stack to
 * the previous route. Renders nothing when there's no history to go back to,
 * so it never strands the user on an entry screen. `usePathname` makes it
 * re-evaluate `canGoBack` on every navigation.
 */
export function BackButton({
  color = "#F5F3F8",
  tint = "rgba(14,10,22,0.55)",
}: {
  color?: string;
  tint?: string;
}) {
  const router = useRouter();
  usePathname();
  const insets = useSafeAreaInsets();
  if (!router.canGoBack()) return null;
  return (
    <Pressable
      style={[styles.btn, { top: insets.top + 10, backgroundColor: tint }]}
      onPress={() => router.back()}
      hitSlop={8}
      accessibilityRole="button"
      accessibilityLabel="Gå tilbage"
    >
      <IconArrowLeft size={22} color={color} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  btn: {
    position: "absolute",
    left: 14,
    zIndex: 50,
    width: 40,
    height: 40,
    borderRadius: 999,
    alignItems: "center",
    justifyContent: "center",
    _web: { cursor: "pointer" as never, backdropFilter: "blur(6px)" as never },
  },
});
