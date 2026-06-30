import { Image } from "@/components/Image";
import { Screen } from "@/components/Screen";
import { Text } from "@/components/text/Text";
import { StyleSheet } from "react-native-unistyles";

export default function Challenge() {
  return (
    <Screen variant="modal">
      <Text variant="body">Hej venner!</Text>

      <Text variant="body">Vi har sendt Challenge en tur i værkstedet og derfor er det midlertidigt sat i bero.</Text>

      <Text variant="body">Men frygt ej – vi arbejder på at få det ud og leve i en opdateret udgave i nær fremtid!</Text>

      <Text variant="body">Vi glæder os til at vise det til jer!</Text>

      <Text variant="body">Alt det bedste,</Text>
      <Text variant="body">PL Showet</Text>

      <Image source={{ uri: "https://ik.imagekit.io/dhc3ewhwfu/cheers.jpg?updatedAt=1760985772264" }} style={styles.image} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  image: {
    aspectRatio: 4 / 3,
    width: "100%",
  },
});
