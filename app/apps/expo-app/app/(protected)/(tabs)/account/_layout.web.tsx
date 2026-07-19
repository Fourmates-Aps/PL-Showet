import { Slot } from "expo-router";
import { View } from "react-native";
import { StyleSheet } from "react-native-unistyles";

export default function AccountLayoutWeb() {
  return (
    <View style={styles.container}>
      <Slot />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 32,
    maxWidth: 1000,
    marginHorizontal: "auto",
    width: "100%",
  },
});
