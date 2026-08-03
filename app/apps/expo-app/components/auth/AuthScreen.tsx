import { ReactNode } from "react";
import { ScrollView, View } from "react-native";
import { StyleSheet } from "react-native-unistyles";
import { BottomOverlay } from "@/components/BottomOverlay";
import { Screen } from "@/components/Screen";
import { isWeb } from "@/utils/isIOS";
import "./autofillFix";

/**
 * Shared shell for the auth funnel. On mobile it keeps the standard pattern —
 * content anchored to the top, the primary action pinned to the bottom within
 * thumb reach. On web the same form becomes a single contained card, centred in
 * its panel with the action in flow, so the screen reads as one composed unit
 * instead of a header floating above an empty void. The web container scrolls
 * when the form is taller than the panel, and centres it when it isn't.
 */
interface AuthScreenProps {
  children: ReactNode;
  /** Primary action(s) for the screen — typically the submit button. */
  action: ReactNode;
  scrollEnabled?: boolean;
}

export const AuthScreen = ({ children, action, scrollEnabled = true }: AuthScreenProps) => {
  if (isWeb) {
    return (
      <ScrollView style={styles.webScroll} contentContainerStyle={styles.webContent} keyboardShouldPersistTaps="handled">
        <View style={styles.card}>
          {children}
          <View style={styles.actions}>{action}</View>
        </View>
      </ScrollView>
    );
  }

  return (
    <Screen variant="modal" scrollEnabled={scrollEnabled} keyboardShouldPersistTaps="handled">
      {children}
      <BottomOverlay>{action}</BottomOverlay>
    </Screen>
  );
};

const styles = StyleSheet.create((theme) => ({
  webScroll: {
    flex: 1,
    backgroundColor: theme.color.background.primary,
  },
  webContent: {
    flexGrow: 1,
    alignItems: "center",
    /* Anchor to the top rather than centring: the panel is nearly as tall as the
       form, and centring pushed the brand headline up under the panel's top
       edge. Top-aligned keeps the eyebrow and title always visible, and the
       ScrollView still scrolls if the viewport is short. */
    justifyContent: "flex-start",
    paddingHorizontal: theme.spacing.page.horizontal,
    paddingTop: theme.spacing.core[300],
    paddingBottom: theme.spacing.core[300],
  },
  card: {
    width: "100%",
    maxWidth: 420,
  },
  actions: {
    marginTop: theme.spacing.core[300],
    width: "100%",
  },
}));
