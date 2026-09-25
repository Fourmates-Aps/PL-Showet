import { Row } from "../Row";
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

  /* Three parts, not four buttons in a row — the same structure the site's
     player uses. The side groups are flex: 1 and align towards the middle, so
     the play button sits dead centre of the screen and the two skip buttons are
     equidistant from it no matter what else the row carries. Laying these out
     as four siblings (however they are justified) moves the play button off
     centre the moment the sides are not the same width, which is what the
     speed toggle did.

     Order follows the site: speed, skip back, gold play, skip forward. */
  return (
    <>
      <Row style={[styles.side, styles.sideLeft]}>
        <Pressable style={styles.button} onPress={cycleSpeed} accessibilityRole="button" accessibilityLabel={`Hastighed ${speed}x`}>
          <Text size={3} style={styles.speedText}>{`${speed}×`}</Text>
        </Pressable>
        <Pressable style={styles.button} onPress={handleBackward} accessibilityRole="button" accessibilityLabel="Spol 15 sekunder tilbage">
          <Icon name="RewindBackward15" size="xs" />
        </Pressable>
      </Row>

      <Pressable
        style={[styles.button, styles.playButton]}
        onPress={togglePlay}
        accessibilityRole="button"
        accessibilityLabel={isPlaying ? "Pause" : "Afspil"}
      >
        {/* {isLoading ? (
          <LoadingOnTertiarySmall />
        ) : (
          <Icon variant="filled" name={isPlaying ? "PlayerPause" : "PlayerPlay"} size="s" color="onTertiary" />
        )} */}
        <Icon variant="filled" name={isPlaying ? "PlayerPause" : "PlayerPlay"} size="xs" color="onAccent" />
      </Pressable>

      <Row style={[styles.side, styles.sideRight]}>
        <Pressable style={styles.button} onPress={handleForward} accessibilityRole="button" accessibilityLabel="Spol 15 sekunder frem">
          <Icon name="RewindForward15" size="xs" />
        </Pressable>
      </Row>
    </>
  );
};

/* The site's play button is noticeably smaller relative to the screen than the
   64px this used, and its skip icons are lighter. Not on the core scale, which
   jumps 48 -> 64 with nothing between. */
const buttonSize = 56;

const styles = StyleSheet.create((theme) => ({
  /* Equal-width halves either side of the play button. Their contents hug the
     centre, so the row stays balanced around it however many buttons a side
     holds. */
  side: {
    flex: 1,
    alignItems: "center",
    gap: theme.spacing.core[25],
  },
  sideLeft: {
    justifyContent: "flex-end",
  },
  sideRight: {
    justifyContent: "flex-start",
  },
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
    /* The gap to each skip button. Both sides are equal by construction now,
       so this is the one number that sets the spacing around the play button. */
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
