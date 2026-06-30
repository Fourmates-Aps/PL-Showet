import { Text } from "@/components/text/Text";
import { PressableText } from "../text/PressableText";
import { useSelector } from "@/redux";
import { mediaPlayerSelectors } from "@/redux/mediaPlayer.slice";
import { formatTime } from "@/utils/formatTime";
import RNSlider from "@react-native-community/slider";
import { useReducer } from "react";
import { View } from "react-native";
import { StyleSheet, withUnistyles } from "react-native-unistyles";
import { useMediaPlayer } from "./useMediaPlayer";

const Slider = withUnistyles(RNSlider, (theme) => ({
  minimumTrackTintColor: theme.color.foreground.primary,
  maximumTrackTintColor: theme.color.foreground.disabled,
  thumbTintColor: theme.color.foreground.primary,
}));

export const ProgressSlider = () => {
  const { seek, setCurrentTime } = useMediaPlayer();
  const media = useSelector(mediaPlayerSelectors.selectCurrentlyPlaying)!;
  const currentTime = useSelector(mediaPlayerSelectors.selectCurrentTime);
  const [shouldDisplayTimeLeft, toggleShouldDisplayTimeLeft] = useReducer((state) => !state, false);

  const formattedCurrentTime = formatTime(currentTime ?? 0);
  const formattedDuration = formatTime(media.duration ?? 0);
  const formattedTimeLeft = "-" + formatTime((media.duration ?? 0) - (currentTime ?? 0));

  return (
    <View style={styles.container}>
      <Slider
        value={currentTime ?? 0}
        minimumValue={0}
        maximumValue={media.duration ?? 0}
        onValueChange={setCurrentTime}
        onSlidingComplete={seek}
      />
      <View style={styles.timeContainer}>
        <Text size={2}>{formattedCurrentTime}</Text>
        <PressableText size={2} onPress={toggleShouldDisplayTimeLeft} suppressHighlighting>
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
}));
