import { BottomOverlay } from "@/components/BottomOverlay";
import { Button } from "@/components/Button";
import { Screen } from "@/components/Screen";
import { router } from "expo-router";
import { StyleSheet } from "react-native-unistyles";
import Video, { ResizeMode } from "react-native-video";

export default function WelcomeMember() {
  const handleNext = () => {
    router.dismissAll();
    router.dismissAll();
    router.dismissAll();
  };

  return (
    <Screen scrollEnabled={false} contentContainerStyle={styles.screen}>
      <Video
        source={{ uri: `https://stream.mux.com/VMSuE7dqhNChQabPv202Q501LYo012202O4NWheJaRvSUC4.m3u8` }}
        debug={{ enable: __DEV__, thread: __DEV__ }}
        resizeMode={ResizeMode.COVER}
        playWhenInactive={false}
        playInBackground={false}
        enterPictureInPictureOnLeave={false}
        preventsDisplaySleepDuringVideoPlayback={false}
        ignoreSilentSwitch="ignore"
        showNotificationControls={false}
        style={styles.video}
        onEnd={handleNext}
      />
      <BottomOverlay>
        <Button variant="secondary" onPress={handleNext}>
          Fortsæt
        </Button>
      </BottomOverlay>
    </Screen>
  );
}

const styles = StyleSheet.create((theme) => ({
  screen: {
    justifyContent: "center",
    alignItems: "center",
  },
  video: {
    width: theme.dimension.page.width - theme.spacing.page.horizontal * 2,
    marginHorizontal: theme.spacing.page.horizontal,
    aspectRatio: theme.dimension.aspectRatio.episodeCard,
    borderRadius: theme.dimension.borderRadius.large,
    overflow: "hidden",
  },
}));
