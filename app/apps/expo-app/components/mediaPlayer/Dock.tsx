// eslint-disable-next-line no-restricted-imports -- the dock styles RN primitives directly, matching the web player bar.
import { Image, Pressable, Text, View } from "react-native";
import Animated, { interpolate, SharedValue, useAnimatedStyle } from "react-native-reanimated";
import { StyleSheet } from "react-native-unistyles";
import { IconPlayerPauseFilled, IconPlayerPlayFilled } from "@tabler/icons-react-native";
import { useSelector } from "@/redux";
import { mediaPlayerSelectors } from "@/redux/mediaPlayer.slice";
import { Content } from "../content/types";
import { animationBreakpoints, DOCK_HEIGHT } from "./constants";
import { useMediaPlayer } from "./useMediaPlayer";
import { episodeImage } from "@/utils/muxImage";

/**
 * The collapsed state of the player: a bar across the bottom with the artwork,
 * the title and a play/pause button, mirroring the dock on plshowet.dk.
 *
 * It replaces the title-only strip that used to sit above the tab bar, and the
 * play/pause button that lived *inside* that tab bar. With the tab bar gone the
 * dock is self-contained: everything needed to control playback while browsing
 * is in this one row.
 *
 * Opacity is driven by the sheet's own position rather than by state, so the bar
 * cross-fades out as the full player is dragged up instead of popping.
 */

/** Also used by the expanded player's now-playing row. */
// Width-capped so a small image is decoded, not the full-res original.
export const artworkFor = (media: Content | null): string | undefined => episodeImage(media, { width: 160 });

export const Dock = ({ animatedPosition }: { animatedPosition?: SharedValue<number> }) => {
  const { expand, isOpen, isPlaying, togglePlay } = useMediaPlayer();
  const media = useSelector(mediaPlayerSelectors.selectCurrentlyPlaying);
  const collection = useSelector(mediaPlayerSelectors.selectCurrentlyPlayingCollection);

  const animatedStyle = useAnimatedStyle(() => ({
    opacity: typeof animatedPosition !== "undefined" ? interpolate(animatedPosition.value, [100, animationBreakpoints.top], [0, 1]) : 1,
  }));

  if (!media) return null;

  const artwork = artworkFor(media);
  const subtitle = collection === "on-tour" ? "On Tour" : "PL Showet";

  return (
    <Animated.View style={[styles.container, animatedStyle]} pointerEvents={isOpen ? "none" : "auto"}>
      {/* The play button used to be nested INSIDE the "open the player"
          Pressable. Two Pressables competing for the same touch means the outer
          one takes it, so tapping play expanded the sheet instead of pausing —
          which reads as a dead button. They are siblings now, each owning its
          own area, so neither can swallow the other's tap. */}
      <View style={styles.row}>
        <Pressable
          style={styles.openArea}
          onPress={expand}
          accessibilityRole="button"
          accessibilityLabel={`Åbn afspiller: ${media.title}`}
        >
          <View style={styles.artwork}>{!!artwork && <Image source={{ uri: artwork }} style={styles.artworkImg} resizeMode="cover" />}</View>

          <View style={styles.meta}>
            <Text style={styles.title} numberOfLines={1}>
              {media.title}
            </Text>
            <Text style={styles.subtitle} numberOfLines={1}>
              {subtitle}
            </Text>
          </View>
        </Pressable>

        <Pressable
          onPress={togglePlay}
          style={styles.playBtn}
          hitSlop={10}
          accessibilityRole="button"
          accessibilityLabel={isPlaying ? "Pause" : "Afspil"}
        >
          {isPlaying ? <IconPlayerPauseFilled size={20} color="#0D0013" /> : <IconPlayerPlayFilled size={20} color="#0D0013" />}
        </Pressable>
      </View>
    </Animated.View>
  );
};

const styles = StyleSheet.create({
  container: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    height: DOCK_HEIGHT,
  },
  row: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingHorizontal: 14,
  },
  /* Everything except the play button: artwork and titles open the player. */
  openArea: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    minWidth: 0,
  },
  artwork: {
    width: 44,
    height: 44,
    borderRadius: 6,
    overflow: "hidden",
    backgroundColor: "#2D0539",
  },
  artworkImg: {
    width: "100%",
    height: "100%",
  },
  meta: {
    flex: 1,
    minWidth: 0,
  },
  title: {
    fontFamily: "InterSemiBold",
    fontSize: 13.5,
    color: "#FAF9FB",
  },
  subtitle: {
    fontFamily: "Inter",
    fontSize: 11.5,
    color: "rgba(250,249,251,0.5)",
    marginTop: 2,
  },
  playBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#D0AE55",
  },
});
