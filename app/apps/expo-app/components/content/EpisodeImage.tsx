import { ImageStyle } from "react-native";
import { StyleSheet } from "react-native-unistyles";
import { Gradient } from "../Gradient";
import { Image } from "../Image";

interface EpisodeImageProps {
  image: string;
  style?: ImageStyle;
}

export const EpisodeImage = ({ image }: EpisodeImageProps) => (
  <>
    <Image style={styles.image} source={{ uri: image }} />
    <Gradient.Card style={[styles.image, styles.gradientOverlay]} />
    {/* <BlurOverlay colors={colors} locations={locations} style={StyleSheet.absoluteFill} /> */}
  </>
);

const styles = StyleSheet.create((theme) => ({
  image: {
    ...StyleSheet.absoluteFillObject,
    bottom: theme.dimension.core[400],
  },
  gradientOverlay: {
    top: 150,
  },
}));
