import { useSelector } from "@/redux";
import { useCollection } from "@/api/content";
import { mediaPlayerSelectors } from "@/redux/mediaPlayer.slice";
import { dimension } from "@/theme/dimension";
import { motion } from "@/theme/motion";
import { spacing } from "@/theme/spacing";
import { BottomSheetModal } from "@gorhom/bottom-sheet";
import { useEffect, useRef, useState } from "react";
import { ActivityIndicator, StyleProp, View, ViewStyle } from "react-native";
import { Gesture, GestureDetector } from "react-native-gesture-handler";
import Orientation, { useDeviceOrientationChange } from "react-native-orientation-locker";
import Animated, { interpolate, SharedValue, useDerivedValue, useSharedValue, withTiming } from "react-native-reanimated";
import { StyleSheet } from "react-native-unistyles";
import Video, { ResizeMode, VideoMetadata, ViewType } from "react-native-video";
import { Gradient } from "../Gradient";
import { Icon } from "../icon/Icon";
import { Pressable } from "../Pressable";
import { Row } from "../Row";
import { Controls } from "./Controls";
import { ProgressSlider } from "./ProgressSlider";
import { SleepTimer } from "./SleepTimer";
import { MediaType, useMediaPlayer } from "./useMediaPlayer";
import { isAndroid, isIOS } from "@/utils/isIOS";
import { animationBreakpoints, landscapeOrientations } from "./constants";
import { NowPlaying } from "./NowPlaying";
import { core } from "@/theme/color/core";
import { Text } from "../text/Text";
import { RadioGroup } from "../radioGroup/RadioGroup";
import { RadioGroupVariant } from "../radioGroup/types";
import { Content } from "../content/types";
import { Image } from "../Image";
import { getPlaybackUrl, requiresSignedToken } from "@/utils/getPlaybackUri";
import { getPlaybackToken } from "@/services/mux/getPlaybackToken";
import { CastingOverlay } from "./CastingOverlay";
import { Chromecast } from "./Chromecast";

interface MediaPlayerProps {
  style?: StyleProp<ViewStyle>;
  animatedPosition?: SharedValue<number>;
}

export const MediaPlayer = ({ style, animatedPosition }: MediaPlayerProps) => {
  const sleepTimerRef = useRef<BottomSheetModal>(null);
  const {
    isOpen,
    isVideo,
    videoRef,
    collapse,
    togglePlay,
    isFullscreen,
    enterFullscreen,
    isLoading,
    prefersContentType,
    setPrefersContentType,
    Chromecast: { isCasting },
    props,
  } = useMediaPlayer();
  const media = useSelector(mediaPlayerSelectors.selectCurrentlyPlaying);

  /* For signed (premium) content, mint a short-lived Mux token before building the URL. */
  const [token, setToken] = useState<string | undefined>();
  useEffect(() => {
    let cancelled = false;
    if (media && requiresSignedToken(media, isVideo)) {
      getPlaybackToken(media.id, isVideo ? "video" : "audio").then((t) => {
        if (!cancelled) setToken(t ?? undefined);
      });
    } else {
      setToken(undefined);
    }
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [media?.id, isVideo]);

  const uri = getPlaybackUrl(media, isVideo, token);
  const { data: collection } = useCollection(media?.collection);

  const isHighlight = media?.type === "Highlight";
  const resizeMode = media?.orientation === "Landscape" ? ResizeMode.CONTAIN : ResizeMode.COVER;
  const isLandscapeRef = useRef(false);

  const shouldPreventDisplaySleep = isFullscreen || (isOpen && media?.content_type === "Video");
  const shouldEnterPictureInPictureOnLeave = (isIOS || (isAndroid && isOpen)) && isVideo;
  const viewType = isIOS ? (media?.premium ? ViewType.SURFACE_SECURE : ViewType.SURFACE) : ViewType.SURFACE;

  const metadata: VideoMetadata | undefined = media
    ? {
        title: media.title,
        artist: "PL Showet",
        description: media.description ?? undefined,
        imageUri: media.image ?? collection?.image ?? undefined,
      }
    : undefined;

  const imageOpacity = useDerivedValue(() => {
    return typeof animatedPosition !== "undefined" ? interpolate(animatedPosition.value, [100, animationBreakpoints.top], [1, 0]) : 0;
  });

  const controlsPosition = useSharedValue(0);
  const controlsOpacity = useSharedValue(1);

  const toggleIsControlsVisible = () => {
    // setIsControlsVisible(!isControlsVisible);
    const isVisible = controlsOpacity.value === 1;

    controlsOpacity.value = withTiming(isVisible ? 0 : 1, {
      duration: motion.duration.mediaPlayer.controlsVisibility,
      easing: isVisible ? motion.easing.mediaPlayer.controlsOpacityOut : motion.easing.mediaPlayer.controlsOpacityIn,
    });

    controlsPosition.value = withTiming(isVisible ? buttonSize + spacing.section.paddingTop : 0, {
      duration: motion.duration.mediaPlayer.controlsVisibility,
      easing: motion.easing.mediaPlayer.controlsPosition,
    });
  };

  const singleTap = Gesture.Tap().maxDuration(250).onStart(toggleIsControlsVisible);

  useDeviceOrientationChange((newOrientation) => {
    if (isLandscapeRef.current || !landscapeOrientations.includes(newOrientation) || !isOpen || !isVideo || isCasting) return;

    enterFullscreen();
    Orientation.lockToLandscape();
  });

  const handleBack = () => {
    if (isOpen) {
      collapse();
    } else {
      // The button hides underneath the bottom tab Play toggle, so we just mimics the behaviour of the toggle
      togglePlay();
    }
  };

  const previousMediaRef = useRef<Content | null>(null);
  const [shouldDisplayMedia, setShouldDisplayMedia] = useState(false);

  useEffect(() => {
    const hasPreviousMedia = !!previousMediaRef.current;

    if (!media) {
      setShouldDisplayMedia(false);
    } else if (media && !hasPreviousMedia) {
      setTimeout(() => {
        setShouldDisplayMedia(true);
      }, 1000);
    }

    previousMediaRef.current = media;
  }, [media]);

  const shouldDisplayVideo = shouldDisplayMedia && !isCasting;
  const shouldDisplayImage = !isVideo || isCasting;
  const shouldDisplayLoading = isLoading && !isCasting;
  const shouldDisplayFullscreenButton = isVideo && !isCasting;

  return (
    <>
      <View style={[styles.container, style]}>
        <NowPlaying />
        {media && (
          <>
            <Animated.View style={[styles.imageContainer, { opacity: imageOpacity }]}>
              {shouldDisplayVideo && (
                <Video
                  ref={videoRef}
                  paused={true}
                  source={{ uri, metadata }}
                  style={isVideo ? (media.orientation === "Landscape" ? styles.videoPlayerLandscape : styles.videoPlayer) : styles.audioPlayer}
                  debug={{ enable: __DEV__, thread: __DEV__ }}
                  resizeMode={resizeMode}
                  playWhenInactive={!isHighlight}
                  playInBackground={!isHighlight}
                  enterPictureInPictureOnLeave={shouldEnterPictureInPictureOnLeave}
                  preventsDisplaySleepDuringVideoPlayback={shouldPreventDisplaySleep}
                  ignoreSilentSwitch="ignore"
                  showNotificationControls={!isHighlight}
                  viewType={viewType}
                  {...props}
                />
              )}

              {shouldDisplayLoading && <ActivityIndicator size="large" color={core["purple-100"]} style={styles.loading} />}

              {media.image && shouldDisplayImage && (
                <>
                  <Image source={{ uri: media.image }} style={styles.image} />
                  {isCasting && <CastingOverlay />}
                </>
              )}

              {/* {isMatchViewVisible && <MatchView home={6} away={8} style={styles.image} />} */}

              <Gradient.MediaPlayer style={styles.gradient} />
            </Animated.View>

            {isIOS && (
              <GestureDetector gesture={singleTap}>
                <View style={styles.touchable}></View>
              </GestureDetector>
            )}

            <Row style={styles.topBar}>
              <Pressable style={styles.button} onPress={handleBack}>
                <Icon name="ArrowLeft" size="xs" strokeWidth={2} />
              </Pressable>

              <Row>
                {/* <Pressable style={styles.button} onPress={() => {}}>
                  <Icon name="Adjustments" size="xs" strokeWidth={2} />
                </Pressable> */}

                <Chromecast style={styles.button} />

                {shouldDisplayFullscreenButton && (
                  <Pressable style={styles.button} onPress={enterFullscreen}>
                    <Icon name="ArrowsMaximize" size="xs" strokeWidth={2} />
                  </Pressable>
                )}
              </Row>
            </Row>

            <Animated.View style={[styles.content, { transform: [{ translateY: controlsPosition }] }]}>
              <Animated.View style={{ opacity: controlsOpacity }}>
                {!!media?.video_playback_id && !isCasting && (
                  <RadioGroup
                    variant={RadioGroupVariant.Checkbox}
                    onSelect={setPrefersContentType}
                    value={prefersContentType}
                    items={[
                      {
                        title: "Audio",
                        value: "Audio" as MediaType,
                        icon: "Headphones",
                      },
                      {
                        title: "Video",
                        value: "Video" as MediaType,
                        icon: "DeviceTv",
                      },
                    ]}
                  />
                )}

                <Text variant="h3" ellipsizeMode="tail" style={styles.title} numberOfLines={2}>
                  {media.title}
                </Text>
              </Animated.View>

              <ProgressSlider />

              <Animated.View style={[styles.controls, { opacity: controlsOpacity }]}>
                <Controls />
              </Animated.View>
            </Animated.View>
          </>
        )}
      </View>
      <SleepTimer ref={sleepTimerRef} />
    </>
  );
};

const buttonSize = dimension.core[400];

const styles = StyleSheet.create((theme) => ({
  container: {
    flexGrow: 1,
    justifyContent: "flex-end",
    backgroundColor: theme.color.background.mediaPlayer,
  },
  topBar: {
    position: "absolute",
    top: theme.spacing.page.top + theme.spacing.page.insets.top,
    left: 0,
    right: 0,
    paddingHorizontal: theme.spacing.page.horizontal,
    justifyContent: "space-between",
    zIndex: 10,
  },
  content: {
    paddingHorizontal: theme.spacing.page.horizontal,
    paddingBottom: theme.dimension.core[300],
  },
  imageContainer: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: dimension.mediaPlayer.imageBottomPosition,
    backgroundColor: theme.color.background.mediaPlayer,
  },
  image: {
    ...StyleSheet.absoluteFillObject,
    resizeMode: "cover",
  },
  gradient: {
    ...StyleSheet.absoluteFillObject,
    top: 0,
  },
  controls: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    height: buttonSize,
  },
  buttonContainer: {
    justifyContent: "flex-end",
    flex: 1,
  },
  button: {
    alignItems: "center",
    justifyContent: "center",
    width: theme.dimension.core[300],
    height: theme.dimension.core[300],
  },
  audioPlayer: {
    opacity: 0,
    visibility: "hidden",
    ...StyleSheet.absoluteFillObject,
  },
  videoPlayerLandscape: {
    position: "absolute",
    left: 0,
    right: 0,
    top: theme.dimension.page.height / 2 - theme.dimension.page.width / theme.dimension.aspectRatio.video / 2 - 50,
    aspectRatio: theme.dimension.aspectRatio.video,
  },
  videoPlayer: StyleSheet.absoluteFillObject,
  touchable: {
    ...StyleSheet.absoluteFillObject,
    top: spacing.page.top + 50,
  },
  loading: {
    ...StyleSheet.absoluteFillObject,
    justifyContent: "center",
    alignItems: "center",
  },
  title: {
    width: "95%",
    marginTop: theme.spacing.core[75],
  },
}));
