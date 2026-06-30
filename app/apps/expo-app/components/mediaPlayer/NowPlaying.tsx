import { useSelector } from "@/redux";
import { mediaPlayerSelectors } from "@/redux/mediaPlayer.slice";
import { core } from "@/theme/color/core";
import { TouchableOpacity } from "react-native";
import { StyleSheet } from "react-native-unistyles";
import { Gradient } from "../Gradient";
import { Text } from "../text/Text";
import { useMediaPlayer } from "./useMediaPlayer";

export const NowPlaying = () => {
  const { expand } = useMediaPlayer();
  const title = useSelector(mediaPlayerSelectors.selectCurrentlyPlayingTitle);
  const collection = useSelector(mediaPlayerSelectors.selectCurrentlyPlayingCollection);

  return (
    <TouchableOpacity style={styles.container} onPress={expand} activeOpacity={0.8}>
      {(collection === "on-tour" || title === "Clubhouse") && (
        <Text style={styles.text}>{collection === "on-tour" ? "On Tour" : "PL Showet"}:</Text>
      )}

      <Text style={[styles.text, styles.title]} variant="bold" numberOfLines={1} ellipsizeMode="tail">
        {title}
      </Text>

      <Gradient.MediaPlayer start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={styles.gradient} />
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create((theme) => ({
  container: {
    position: "absolute",
    top: 0,
    left: theme.spacing.page.horizontal,
    right: theme.spacing.page.horizontal,
    flexDirection: "row",
    alignItems: "center",
    gap: theme.spacing.core[25],
  },
  text: {
    lineHeight: theme.dimension.mediaPlayer.snapPointDifference,
    color: core["neutral-100"],
  },
  title: {
    flex: 1,
  },
  gradient: {
    position: "absolute",
    top: 0,
    right: 0,
    height: theme.dimension.mediaPlayer.snapPointDifference,
    width: theme.dimension.mediaPlayer.nowPlayingGradientWidth,
  },
}));
