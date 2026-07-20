import { Screen } from "@/components/Screen";
import { Text } from "@/components/text/Text";
import { View } from "react-native";
import { StyleSheet } from "react-native-unistyles";
import { useConfig } from "@/utils/useConfig";

export default function Rejser() {
  const config = useConfig();

  return (
    <Screen variant="bare" webHasMaxWidth={false}>
      <View style={styles.container}>
        <View style={styles.content}>
          <Text variant="h1" style={styles.title}>
            Rejser
          </Text>
          <Text variant="body" style={styles.description}>
            Eksklusive rejsetilbud til kommende kampe gennem vores partner. 
            Her vil du snart kunne finde fantastiske fodboldrejser og pakker!
          </Text>
        </View>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create((theme) => ({
  container: {
    flex: 1,
    paddingTop: theme.spacing.card.padding,
    paddingHorizontal: theme.spacing.card.padding,
  },
  content: {
    maxWidth: 600,
    width: "100%",
    alignSelf: "center",
  },
  title: {
    marginBottom: 16,
  },
  description: {
    color: theme.color.foreground.secondary,
    lineHeight: 24,
  },
}));
