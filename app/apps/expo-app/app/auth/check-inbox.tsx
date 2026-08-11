import { Icon } from "@/components/icon/Icon";
import { Screen } from "@/components/Screen";
import { View } from "react-native";
// eslint-disable-next-line no-restricted-imports
import { Text } from "react-native";
import { StyleSheet } from "react-native-unistyles";

function CheckInbox() {
  return (
    <Screen variant="modal" scrollEnabled={false} center>
      <View style={styles.container}>
        <View style={styles.badge}>
          <Icon name="Check" size="l" color="onAccent" strokeWidth={2.6} />
        </View>

        <Text style={styles.eyebrow}>Sendt afsted</Text>
        <Text style={styles.title}>Tjek din indbakke</Text>
        <Text style={styles.body}>Vi har sendt dig en email med et link til at nulstille din adgangskode.</Text>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create((theme) => ({
  container: {
    alignItems: "center",
    justifyContent: "center",
  },
  badge: {
    width: 88,
    height: 88,
    borderRadius: 44,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: theme.color.foreground.secondary,
    marginBottom: theme.spacing.core[200],
    boxShadow: `0 0 0 8px ${theme.color.foreground.secondary}22`,
  },
  eyebrow: {
    fontFamily: theme.font.family.InterSemiBold,
    fontSize: 12,
    letterSpacing: 1.6,
    textTransform: "uppercase",
    color: theme.color.foreground.secondary,
    marginBottom: theme.spacing.core[50],
  },
  title: {
    fontFamily: theme.font.family.Anton,
    fontSize: theme.font.size[7],
    letterSpacing: 0.5,
    textTransform: "uppercase",
    textAlign: "center",
    color: theme.color.foreground.primary,
    marginBottom: theme.spacing.core[100],
  },
  body: {
    fontFamily: theme.font.family.Inter,
    fontSize: theme.font.size[4],
    lineHeight: theme.font.size[4] * 1.4,
    textAlign: "center",
    color: theme.color.foreground.tertiary,
    maxWidth: 300,
  },
}));

export default CheckInbox;
