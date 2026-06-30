import { Linking, StyleProp, ViewStyle } from "react-native";
import { StyleSheet } from "react-native-unistyles";
import { Text } from "../text/Text";
import { Pressable } from "../Pressable";
import { Image } from "../Image";

interface PrizeProps {
  style?: StyleProp<ViewStyle>;
  source: string;
  number: number;
  name: string;
  link: string;
  price: string;
}

export const Prize = ({ style, source, number, name, link, price }: PrizeProps) => {
  return (
    <Pressable style={[styles.container, style]} onPress={() => Linking.openURL(link)}>
      <Image source={{ uri: source }} style={{ width: "90%", aspectRatio: 1.2 }} contentFit="contain" />
      <Text style={styles.number} align="center" variant="bold" color="onTertiary" size={6}>
        {number}
      </Text>

      <Text align="center" variant="bold" size={5} style={styles.title}>
        {name}
      </Text>

      <Text align="center" size={4} color="dimmed">
        Værdi {price}
      </Text>
    </Pressable>
  );
};

const styles = StyleSheet.create((theme) => ({
  container: {
    position: "relative",
    alignItems: "center",
    marginBottom: theme.spacing.core[200],
  },
  number: {
    position: "absolute",
    top: 10,
    left: "6%",
    backgroundColor: theme.color.background.tertiary,
    borderRadius: theme.dimension.borderRadius.round,
    lineHeight: theme.dimension.core[300],
    width: theme.dimension.core[300],
    paddingRight: 1,
  },
  image: {
    width: "90%",
    aspectRatio: 1.2,
  },
  imageContainer: {
    width: 300,
    height: 300,
    flex: 1,
  },
  title: {
    marginBottom: theme.spacing.core[50],
  },
}));
