import { dimension } from "@/theme/dimension";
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

  return (
    <>
      <Pressable style={styles.button} onPress={cycleSpeed}>
        <Text size={3} style={styles.speedText}>{`${speed}×`}</Text>
      </Pressable>
      <Pressable style={styles.button} onPress={handleBackward}>
        <Icon name="RewindBackward15" size="s" />
      </Pressable>
      <Pressable style={[styles.button, styles.playButton]} onPress={togglePlay}>
        {/* {isLoading ? (
          <LoadingOnTertiarySmall />
        ) : (
          <Icon variant="filled" name={isPlaying ? "PlayerPause" : "PlayerPlay"} size="s" color="onTertiary" />
        )} */}
        <Icon variant="filled" name={isPlaying ? "PlayerPause" : "PlayerPlay"} size="s" color="onTertiary" />
      </Pressable>
      <Pressable style={styles.button} onPress={handleForward}>
        <Icon name="RewindForward15" size="s" />
      </Pressable>
    </>
  );
};

const buttonSize = dimension.core[400];

const styles = StyleSheet.create((theme) => ({
  button: {
    alignItems: "center",
    justifyContent: "center",
    width: theme.dimension.core[300],
    height: theme.dimension.core[300],
  },
  playButton: {
    width: buttonSize,
    height: buttonSize,
    borderRadius: buttonSize / 2,
    backgroundColor: theme.color.background.tertiary,
    marginHorizontal: theme.spacing.core[75],
    // paddingVertical: 16,
    // paddingLeft: 18,
    // paddingRight: 14,
  },
  hidden: {
    display: "none",
    // opacity: 0,
  },
  speedText: {
    fontWeight: "700",
  },
}));
