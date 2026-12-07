// eslint-disable-next-line no-restricted-imports -- small primitive, styles RN directly.
import { Pressable, Text } from "react-native";
import { StyleSheet } from "react-native-unistyles";
import { useRouter, usePathname } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { IconArrowLeft } from "@tabler/icons-react-native";

/**
 * Back control that pops the navigation Stack. Renders nothing when there's no
 * history, so it never strands the user.
 *
 * - `inline` (preferred for full-bleed pages): a "← Tilbage" row that sits IN the
 *   content flow at the top of the page — it pushes content down instead of
 *   floating over it, so it never overlaps the title/hero.
 * - default (floating): an absolute top-left pill, for screens that can't take an
 *   in-flow row.
 *
 * `usePathname` makes it re-evaluate `canGoBack` on every navigation.
 */
export function BackButton({
  inline = false,
  color = "#F5F3F8",
  tint = "rgba(14,10,22,0.55)",
  label = "Tilbage",
}: {
  inline?: boolean;
  color?: string;
  tint?: string;
  label?: string;
}) {
  const router = useRouter();
  usePathname();
  const insets = useSafeAreaInsets();
  if (!router.canGoBack()) return null;

  if (inline) {
    return (
      <Pressable style={styles.inline} onPress={() => router.back()} hitSlop={8} accessibilityRole="button" accessibilityLabel="Gå tilbage">
        <IconArrowLeft size={20} color={color} />
        <Text style={[styles.inlineLabel, { color }]}>{label}</Text>
      </Pressable>
    );
  }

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
  inline: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    alignSelf: "flex-start",
    paddingVertical: 6,
    paddingRight: 12,
    _web: { cursor: "pointer" as never },
  },
  inlineLabel: { fontFamily: "InterSemiBold", fontSize: 14, letterSpacing: 0.2 },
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
