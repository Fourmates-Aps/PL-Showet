import { Content } from "@/components/Content";
import { Screen } from "@/components/Screen";
import { Text } from "@/components/text/Text";
import { Image } from "react-native";
import { StyleSheet } from "react-native-unistyles";

export default function VerifyEmailScreen() {
  return (
    <Screen style={{ paddingTop: 50 }}>
      <Content>
        <Image
          source={{ uri: "https://i2-prod.mirror.co.uk/article8961715.ece/ALTERNATES/s1023/Manchester-United-v-Stoke-City-Premier-League.jpg" }}
          style={styles.photo}
        />
        <Text>Verificer din email</Text>
      </Content>
    </Screen>
  );
}

const styles = StyleSheet.create((theme) => ({
  photo: {
    width: "100%",
    aspectRatio: theme.dimension.aspectRatio.image,
  },
}));
