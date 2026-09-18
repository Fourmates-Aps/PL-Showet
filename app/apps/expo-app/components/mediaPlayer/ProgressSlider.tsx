import { Text } from "@/components/text/Text";
import { PressableText } from "../text/PressableText";
import { useSelector } from "@/redux";
import { mediaPlayerSelectors } from "@/redux/mediaPlayer.slice";
import { formatTime } from "@/utils/formatTime";
import RNSlider from "@react-native-community/slider";
import { useReducer } from "react";
import { View } from "react-native";
import { StyleSheet, withUnistyles } from "react-native-unistyles";
import { PREVIEW_SECONDS, useMediaPlayer } from "./useMediaPlayer";

/* The site's scrubber: a near-white fill and thumb on a faint track. */
const CLOUD = "#FAF9FB";
const TRACK = "rgba(250,249,251,0.22)";

const Slider = withUnistyles(RNSlider, () => ({
  minimumTrackTintColor: CLOUD,
  maximumTrackTintColor: TRACK,
  thumbTintColor: CLOUD,
}));

export const ProgressSlider = () => {
  const { seek, setCurrentTime, isPreviewLocked } = useMediaPlayer();
  const media = useSelector(mediaPlayerSelectors.selectCurrentlyPlaying)!;
  const currentTime = useSelector(mediaPlayerSelectors.selectCurrentTime);
  const [shouldDisplayTimeLeft, toggleShouldDisplayTimeLeft] = useReducer((state) => !state, false);

  /* A non-member's timeline ends at the preview boundary, not at the episode's
     real duration — the same clamp the site's scrubber uses. */
  const seekMax = isPreviewLocked ? PREVIEW_SECONDS : (media.duration ?? 0);
  const position = Math.min(currentTime ?? 0, seekMax);

  const formattedCurrentTime = formatTime(position);
  const formattedDuration = formatTime(seekMax);
  const formattedTimeLeft = "-" + formatTime(seekMax - position);

  return (
    <View style={styles.container}>
      <Slider value={position} minimumValue={0} maximumValue={seekMax} onValueChange={setCurrentTime} onSlidingComplete={seek} />
      <View style={styles.timeContainer}>
        <Text size={2} style={styles.time}>
          {formattedCurrentTime}
        </Text>
        <PressableText size={2} style={styles.time} onPress={toggleShouldDisplayTimeLeft} suppressHighlighting>
          {shouldDisplayTimeLeft ? formattedTimeLeft : formattedDuration}
        </PressableText>
      </View>
    </View>
  );
};

const styles = StyleSheet.create((theme) => ({
  container: {
    marginBottom: theme.spacing.section.paddingTop,
  },
  timeContainer: {
    flexDirection: "row",
    justifyContent: "space-between",
    paddingHorizontal: theme.spacing.core[25],
    marginTop: -theme.spacing.core[25],
  },
  time: {
    color: "rgba(250,249,251,0.55)",
  },
}));
