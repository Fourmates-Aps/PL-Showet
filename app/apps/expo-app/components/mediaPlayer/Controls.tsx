import { dimension } from "@/theme/dimension";
import { BottomSheetModal } from "@gorhom/bottom-sheet";
import { useRef } from "react";
import { StyleSheet } from "react-native-unistyles";
import { Icon } from "../icon/Icon";
import { Pressable } from "../Pressable";
import { useMediaPlayer } from "./useMediaPlayer";

export const Controls = () => {
  const sleepTimerRef = useRef<BottomSheetModal>(null);
  const { isPlaying, play, pause, seek, currentTimeRef } = useMediaPlayer();

  const togglePlay = () => {
    if (isPlaying) pause();
    else play();
  };

  const handleBackward = () => {
    seek(Math.max((currentTimeRef.current ?? 0) - 15, 0));
  };

  const handleSleepTimer = () => {
    return;
    sleepTimerRef.current?.present();
  };

  const handleForward = () => {
    seek((currentTimeRef.current ?? 0) + 15);
  };

  const handleChapters = () => {};

  return (
    <>
      <Pressable style={[styles.button, styles.hidden]} onPress={handleChapters}>
        <Icon name="Book2" />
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
      <Pressable style={[styles.button, styles.hidden]} onPress={handleSleepTimer}>
        <Icon name="Stopwatch" />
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
}));
