import { Text } from "@/components/text/Text";
import { Link, Stack } from "expo-router";
import { View } from "react-native";
import { StyleSheet } from "react-native-unistyles";

export default function NotFoundScreen() {
  return (
    <>
      <Stack.Screen options={{ title: "Denne side eksisterer ikke" }} />
      <View style={styles.container}>
        <Text variant="h3">Denne side eksisterer ikke</Text>
        <Link href="/" style={styles.link}>
          <Text variant="link">Tryk her for at gå til forsiden</Text>
        </Link>
      </View>
    </>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    padding: 20,
  },
  link: {
    marginTop: 15,
    paddingVertical: 15,
  },
});
