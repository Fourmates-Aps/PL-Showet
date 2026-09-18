import { ReactNode } from "react";
// eslint-disable-next-line no-restricted-imports -- matches the site's screens, which style RN primitives directly.
import { ActivityIndicator, Pressable, ScrollView, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { StyleSheet } from "react-native-unistyles";
import { useModalTopInset } from "@/utils/useModalTopInset";
import { antonLineBox } from "@/utils/antonLineBox";

/**
 * Shared chrome for the cancellation flow's native screens.
 *
 * The flow is only reachable from the app (the website cancels inline from its
 * Abonnement page), so there is no page to copy — these screens follow the
 * site's design language instead: near-black ground, Anton heading, gold primary
 * action and a quiet text link beneath it.
 *
 * New file, imported only by the flow's `.native.tsx` screens, so nothing the
 * website builds is touched.
 */

export const DARK = "#0E0A16";
export const PANEL = "#1C1625";
export const GOLD = "#F2C94C";
export const GRAY = "#9CA3AF";
export const CLOUD = "#FAF9FB";
export const BORDER = "rgba(255,255,255,0.08)";

interface OffboardingLayoutProps {
  title: string;
  subtitle?: string;
  children?: ReactNode;
  /** Gold button at the foot. */
  primaryLabel: string;
  onPrimary: () => void;
  primaryLoading?: boolean;
  /** Quiet text link under it. Omit to show none. */
  secondaryLabel?: string;
  onSecondary?: () => void;
}

export function OffboardingLayout({
  title,
  subtitle,
  children,
  primaryLabel,
  onPrimary,
  primaryLoading,
  secondaryLabel,
  onSecondary,
}: OffboardingLayoutProps) {
  const insets = useSafeAreaInsets();
  /* This flow is presented as a sheet, which on iOS already clears the status
     bar — see the hook for why the inset is Android-only. */
  const topInset = useModalTopInset();

  return (
    <View style={styles.page}>
      <ScrollView
        contentContainerStyle={[styles.content, { paddingTop: topInset + 32 }]}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <Text style={styles.title}>{title}</Text>
        {!!subtitle && <Text style={styles.subtitle}>{subtitle}</Text>}
        {children}
      </ScrollView>

      <View style={[styles.footer, { paddingBottom: insets.bottom + 16 }]}>
        <Pressable style={[styles.primary, primaryLoading && styles.primaryDisabled]} onPress={onPrimary} disabled={primaryLoading}>
          {primaryLoading ? <ActivityIndicator size="small" color={DARK} /> : <Text style={styles.primaryText}>{primaryLabel}</Text>}
        </Pressable>

        {!!secondaryLabel && (
          <Pressable onPress={onSecondary} style={styles.secondary}>
            <Text style={styles.secondaryText}>{secondaryLabel}</Text>
          </Pressable>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: DARK },
  content: { flexGrow: 1, paddingHorizontal: 20, paddingBottom: 32 },
  title: { fontFamily: "Anton", fontSize: 26, lineHeight: 32, ...antonLineBox(26, 32, 12), color: CLOUD, textAlign: "center" },
  subtitle: { fontFamily: "Inter", fontSize: 14.5, lineHeight: 23, color: GRAY, textAlign: "center", marginBottom: 24 },

  footer: {
    paddingHorizontal: 20,
    paddingTop: 16,
    gap: 6,
    borderTopWidth: 1,
    borderTopColor: BORDER,
    backgroundColor: DARK,
  },
  primary: {
    backgroundColor: GOLD,
    borderRadius: 12,
    paddingVertical: 16,
    alignItems: "center",
    justifyContent: "center",
    minHeight: 52,
  },
  primaryDisabled: { opacity: 0.5 },
  primaryText: { fontFamily: "InterSemiBold", fontSize: 14, color: DARK, letterSpacing: 0.3 },
  secondary: { alignItems: "center", paddingVertical: 12 },
  secondaryText: { fontFamily: "InterSemiBold", fontSize: 13.5, color: GRAY },
});
