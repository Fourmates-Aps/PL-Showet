import { StyleSheet } from "react-native-unistyles";
import { Icon } from "../icon/Icon";
import { Pressable } from "../Pressable";
import { Text } from "../text/Text";
import { PLAYBACK_SPEEDS } from "@/redux/mediaPlayer.slice";
import { useMediaPlayer } from "./useMediaPlayer";

export const Controls = () => {
  const { isPlaying, play, pause, seek, currentTimeRef, speed, setSpeed } = useMediaPlayer();

  const togglePlay = () => {
    if (isPlaying) pause();
    else play();
  };

  const handleBackward = () => {
    seek(Math.max((currentTimeRef.current ?? 0) - 15, 0));
  };

  const cycleSpeed = () => {
    const i = PLAYBACK_SPEEDS.indexOf(speed as (typeof PLAYBACK_SPEEDS)[number]);
    setSpeed(PLAYBACK_SPEEDS[(i + 1) % PLAYBACK_SPEEDS.length]);
  };

  const handleForward = () => {
    seek((currentTimeRef.current ?? 0) + 15);
  };

  /* Order and colour follow the site's player: skip back, gold play, skip
     forward, then the speed toggle on the right. */
  return (
    <>
      <Pressable style={styles.button} onPress={handleBackward}>
        <Icon name="RewindBackward15" size="xs" />
      </Pressable>
      <Pressable style={[styles.button, styles.playButton]} onPress={togglePlay}>
        {/* {isLoading ? (
          <LoadingOnTertiarySmall />
        ) : (
          <Icon variant="filled" name={isPlaying ? "PlayerPause" : "PlayerPlay"} size="s" color="onTertiary" />
        )} */}
        <Icon variant="filled" name={isPlaying ? "PlayerPause" : "PlayerPlay"} size="xs" color="onAccent" />
      </Pressable>
      <Pressable style={styles.button} onPress={handleForward}>
        <Icon name="RewindForward15" size="xs" />
      </Pressable>
      <Pressable style={styles.button} onPress={cycleSpeed}>
        <Text size={3} style={styles.speedText}>{`${speed}×`}</Text>
      </Pressable>
    </>
  );
};

/* The site's play button is noticeably smaller relative to the screen than the
   64px this used, and its skip icons are lighter. Not on the core scale, which
   jumps 48 -> 64 with nothing between. */
const buttonSize = 56;

const styles = StyleSheet.create((theme) => ({
  button: {
    alignItems: "center",
    justifyContent: "center",
    width: 44,
    height: 44,
  },
  playButton: {
    width: buttonSize,
    height: buttonSize,
    borderRadius: buttonSize / 2,
    backgroundColor: "#F2C94C",
    marginHorizontal: theme.spacing.core[75],
    // paddingVertical: 16,
    // paddingLeft: 18,
    // paddingRight: 14,
  },
  hidden: {
    display: "none",
    // opacity: 0,
  },
  // The bold face by name, not Inter + fontWeight: Android only has each Inter weight registered as its
  // own family, so a 700 weight there falls back to the system Roboto Bold while iOS shows Inter Bold.
  speedText: {
    fontFamily: theme.font.family.InterBold,
    fontSize: 13,
  },
}));
