import { StyleSheet } from "react-native-unistyles";
import { Image } from "../Image";

export const FixturesLogo = () => (
  <Image style={styles.partner} source={{ uri: "https://plshowet.dk/images/powerFixturesLogo.png" }} resizeMode="contain" />
);

const styles = StyleSheet.create((theme) => ({
  partner: {
    width: "40%",
    minWidth: 160,
    aspectRatio: 470 / 200,
    alignSelf: "center",
    marginBottom: theme.spacing.core[75],
  },
}));
