import { useSelector } from "@/redux";
import { useCollection } from "@/api/content";
import { mediaPlayerSelectors } from "@/redux/mediaPlayer.slice";
import { dimension } from "@/theme/dimension";
import { motion } from "@/theme/motion";
import { spacing } from "@/theme/spacing";
import { BottomSheetModal } from "@gorhom/bottom-sheet";
import { useEffect, useMemo, useRef, useState } from "react";
import { ActivityIndicator, StyleProp, View, ViewStyle } from "react-native";
import { Gesture, GestureDetector } from "react-native-gesture-handler";
import Orientation, { useDeviceOrientationChange } from "react-native-orientation-locker";
import Animated, { interpolate, SharedValue, useDerivedValue, useSharedValue, withTiming } from "react-native-reanimated";
import { StyleSheet } from "react-native-unistyles";
import { ResizeMode, VideoMetadata, ViewType } from "react-native-video";
import { LinearGradient } from "expo-linear-gradient";
import { useUserProfileId } from "@/api/profile";
import { buildMuxData } from "./muxData";
// Platform-split: MuxVideo.tsx wraps react-native-video with Mux Data on native;
// MuxVideo.web.tsx is a plain passthrough (web uses mux-embed in the hook). This
// keeps the native-only @mux SDK out of the web bundle.
import { MuxVideo } from "./MuxVideo";
import { Icon } from "../icon/Icon";
import { Pressable } from "../Pressable";
import { Row } from "../Row";
import { Controls } from "./Controls";
import { ProgressSlider } from "./ProgressSlider";
import { SleepTimer } from "./SleepTimer";
import { MediaType, useMediaPlayer } from "./useMediaPlayer";
import { isAndroid, isIOS } from "@/utils/isIOS";
import { animationBreakpoints, landscapeOrientations } from "./constants";
import { artworkFor, Dock } from "./Dock";
import { core } from "@/theme/color/core";
import { Text } from "../text/Text";
import { RadioGroup } from "../radioGroup/RadioGroup";
import { RadioGroupVariant } from "../radioGroup/types";
import { Content } from "../content/types";
import { Image } from "../Image";
import { requiresSignedToken, resolvePlayback } from "@/utils/getPlaybackUri";
import { useIsMember } from "@/utils/useUserProfile";
import { getPlaybackToken } from "@/services/mux/getPlaybackToken";
import { CastingOverlay } from "./CastingOverlay";
import { Chromecast } from "./Chromecast";

interface MediaPlayerProps {
  style?: StyleProp<ViewStyle>;
  animatedPosition?: SharedValue<number>;
}

/* Ground for the whole player. `theme.color.background.mediaPlayer` is the old
   purple-800; the site's player sits on near-black. */
const DARK = "#0E0A16";
/* Same shape as the theme's mediaPlayer gradient — transparent to solid over the
   lower 60% — just on the new ground, so the artwork fades into it. */
const SCRIM: readonly [string, string] = [`${DARK}00`, `${DARK}ff`];
const SCRIM_STOPS: readonly [number, number] = [0.4, 1];

export const MediaPlayer = ({ style, animatedPosition }: MediaPlayerProps) => {
  const sleepTimerRef = useRef<BottomSheetModal>(null);
  const {
    isOpen,
    isVideo,
    videoRef,
    collapse,
    stop,
    togglePlay,
    isFullscreen,
    enterFullscreen,
    isLoading,
    prefersContentType,
    setPrefersContentType,
    previewEnded,
    unlockPreview,
    Chromecast: { isCasting },
    props,
  } = useMediaPlayer();
  const media = useSelector(mediaPlayerSelectors.selectCurrentlyPlaying);
  const mediaCollection = useSelector(mediaPlayerSelectors.selectCurrentlyPlayingCollection);

  /* For signed (premium) content, mint a Mux token before building the URL.
     `tokenNonce` re-runs this after a playback error with `force`, so a token
     that expired mid-episode is replaced rather than retried as-is. */
  const [token, setToken] = useState<string | undefined>();
  const [tokenNonce, setTokenNonce] = useState(0);
  useEffect(() => {
    let cancelled = false;
    if (media && requiresSignedToken(media, isVideo)) {
      getPlaybackToken(media.id, isVideo ? "video" : "audio", { force: tokenNonce > 0 }).then((t) => {
        if (!cancelled) setToken(t ?? undefined);
      });
    } else {
      setToken(undefined);
    }
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [media?.id, isVideo, tokenNonce]);

  /* Members stream the real episode over a signed url. A member whose token
     could not be minted still gets through on the public stream while that id
     exists (the resolver marks it `degraded`); once it is revoked the resolver
     returns nothing rather than a dead URL. */
  const isMember = useIsMember();
  const playback = resolvePlayback(media, { video: isVideo, token, entitled: isMember });
  const uri = playback.url;

  /* Mux Data metadata for the current episode (membership-tagged via custom_1).
     Memoised per episode so a re-render doesn't reset player_init_time. */
  const viewerId = useUserProfileId();
  const muxData = useMemo(
    () => buildMuxData({ media, isMember, viewerId, playerName: "pl-showet-native" }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [media?.id, isVideo, isMember, viewerId],
  );

  /* Playback failed and a fresh token didn't rescue it. Until now this was
     invisible — `onError` only wrote to the console, so a member saw a player
     that never started and no explanation. */
  const [failed, setFailed] = useState(false);
  const retriedFor = useRef<string | null>(null);
  const trackKey = `${media?.id ?? ""}:${isVideo}`;

  useEffect(() => {
    setFailed(false);
    retriedFor.current = null;
    setTokenNonce(0);
  }, [trackKey]);

  const retryPlayback = () => {
    setFailed(false);
    setTokenNonce((n) => n + 1);
  };

  const playerProps = {
    ...props,
    onError: (e: Parameters<NonNullable<typeof props.onError>>[0]) => {
      /* One silent retry with a fresh token — an expired token looks exactly
         like a broken stream from here. If that fails too, say so. */
      if (media && requiresSignedToken(media, isVideo) && retriedFor.current !== trackKey) {
        retriedFor.current = trackKey;
        setTokenNonce((n) => n + 1);
      } else {
        setFailed(true);
      }
      props.onError?.(e);
    },
  };

  /* Nothing to play at all: an entitled viewer with no token for an episode whose
     public stream is already revoked. */
  const cannotPlay = failed || (!!media && playback.mode === "unavailable");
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

  const artwork = artworkFor(media);
  /* Same series label the dock shows, so the two stay in step. */
  const subtitle = mediaCollection === "on-tour" ? "On Tour" : "PL Showet";

  const shouldDisplayVideo = shouldDisplayMedia && !isCasting;
  const shouldDisplayImage = !isVideo || isCasting;
  const shouldDisplayLoading = isLoading && !isCasting;
  const shouldDisplayFullscreenButton = isVideo && !isCasting;

  return (
    <>
      <View style={[styles.container, style]}>
        <Dock animatedPosition={animatedPosition} />
        {media && (
          <>
            <Animated.View style={[styles.imageContainer, { opacity: imageOpacity }]}>
              {shouldDisplayVideo && (
                <MuxVideo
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
                  muxData={muxData}
                  {...playerProps}
                />
              )}

              {cannotPlay && (
                <View style={styles.playbackError}>
                  <Text style={styles.playbackErrorTitle}>Afspilningen mislykkedes</Text>
                  <Text style={styles.playbackErrorSub}>Tjek din forbindelse og prøv igen.</Text>
                  <Pressable style={styles.playbackErrorBtn} onPress={retryPlayback} accessibilityRole="button">
                    <Text style={styles.playbackErrorBtnText}>PRØV IGEN</Text>
                  </Pressable>
                </View>
              )}

              {shouldDisplayLoading && !cannotPlay && <ActivityIndicator size="large" color={core["purple-100"]} style={styles.loading} />}

              {media.image && shouldDisplayImage && (
                <>
                  <Image source={{ uri: media.image }} style={styles.image} />
                  {isCasting && <CastingOverlay />}
                </>
              )}

              {/* {isMatchViewVisible && <MatchView home={6} away={8} style={styles.image} />} */}

              <LinearGradient colors={SCRIM} locations={SCRIM_STOPS} style={styles.gradient} />
            </Animated.View>

            {isIOS && (
              <GestureDetector gesture={singleTap}>
                <View style={styles.touchable}></View>
              </GestureDetector>
            )}

            {/* Absolutely positioned near the top of the sheet, which at the dock
                stop is exactly where the dock row sits. Fade it with the player
                and stop it swallowing taps meant for the dock. */}
            <Animated.View style={[styles.topBar, { opacity: imageOpacity }]} pointerEvents={isOpen ? "auto" : "none"}>
              <Row style={styles.topBarRow}>
                <Text style={styles.nowPlaying}>AFSPILLER NU</Text>

                <Row>
                  {/* Chevron collapses to the dock; the gold cross stops playback
                      and clears it — the same pair the site's player shows. */}
                  <Pressable style={styles.button} onPress={handleBack}>
                    <Icon name="ChevronDown" size="xs" strokeWidth={2} />
                  </Pressable>
                  {/* <Pressable style={styles.button} onPress={() => {}}>
                  <Icon name="Adjustments" size="xs" strokeWidth={2} />
                </Pressable> */}

                  <Chromecast style={styles.button} />

                  {shouldDisplayFullscreenButton && (
                    <Pressable style={styles.button} onPress={enterFullscreen}>
                      <Icon name="ArrowsMaximize" size="xs" strokeWidth={2} />
                    </Pressable>
                  )}

                  <Pressable style={[styles.button, styles.closeButton]} onPress={stop}>
                    <Icon name="X" size="xs" strokeWidth={2} color="onAccent" />
                  </Pressable>
                </Row>
              </Row>
            </Animated.View>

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

                {/* Artwork, title and series in one row, as the site's player
                    shows them above the scrubber. */}
                <Row style={styles.nowRow}>
                  <View style={styles.nowArtwork}>{!!artwork && <Image source={{ uri: artwork }} style={styles.nowArtworkImg} />}</View>

                  <View style={styles.nowMeta}>
                    <Text style={styles.nowTitle} numberOfLines={1} ellipsizeMode="tail">
                      {media.title}
                    </Text>
                    <Text style={styles.nowSubtitle} numberOfLines={1}>
                      {subtitle}
                    </Text>
                  </View>

                  <Pressable style={styles.nowClose} onPress={stop} accessibilityRole="button" accessibilityLabel="Luk afspiller">
                    <Icon name="X" size="xs" strokeWidth={2} color="tertiary" />
                  </Pressable>
                </Row>
              </Animated.View>

              <ProgressSlider />

              {/* The site shows this the moment a non-member's 30s preview runs
                  out; the wording is copied from it. */}
              {previewEnded && (
                <Row style={styles.previewBanner}>
                  <View style={styles.previewCopy}>
                    <Text style={styles.previewTitle}>Forhåndsvisningen er slut</Text>
                    <Text style={styles.previewSub}>Bliv medlem for at høre hele afsnittet.</Text>
                  </View>
                  <Pressable style={styles.previewCta} onPress={unlockPreview} accessibilityRole="button">
                    <Text style={styles.previewCtaText}>Bliv medlem</Text>
                  </Pressable>
                </Row>
              )}

              <Animated.View style={[styles.controls, { opacity: controlsOpacity }]}>
                <Controls />

                {/* "Lyt andre steder" is built but deliberately not shown. The RSS
                    feed it opens is live, and `ListenElsewhere.tsx` +
                    `utils/podcastFeed.ts` are untouched — restoring the button is
                    this line plus its import, nothing else:

                    <ListenElsewhere contentId={media.id} isPremium={!!media.premium} /> */}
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
    backgroundColor: DARK,
  },
  topBarRow: {
    justifyContent: "space-between",
    alignItems: "center",
  },
  /* Sits over the artwork, so a failure is visible rather than an endless spinner. */
  playbackError: {
    ...StyleSheet.absoluteFillObject,
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    paddingHorizontal: 24,
    backgroundColor: "rgba(14,10,22,0.86)",
  },
  playbackErrorTitle: {
    fontFamily: theme.font.family.Anton,
    fontSize: 18,
    lineHeight: 24,
    color: "#FAF9FB",
    textAlign: "center",
  },
  playbackErrorSub: {
    fontFamily: theme.font.family.Inter,
    fontSize: 13,
    lineHeight: 19,
    color: "rgba(250,249,251,0.65)",
    textAlign: "center",
  },
  playbackErrorBtn: {
    marginTop: 6,
    paddingVertical: 10,
    paddingHorizontal: 22,
    borderRadius: 999,
    backgroundColor: "#F2C94C",
  },
  playbackErrorBtnText: {
    fontFamily: theme.font.family.InterBold,
    fontSize: 12,
    letterSpacing: 1,
    color: "#0E0A16",
  },
  previewBanner: {
    alignItems: "center",
    gap: 12,
    marginBottom: theme.spacing.core[100],
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderRadius: 12,
    backgroundColor: "rgba(255,255,255,0.06)",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.10)",
  },
  previewCopy: {
    flex: 1,
    minWidth: 0,
  },
  previewTitle: {
    fontFamily: theme.font.family.InterSemiBold,
    fontSize: 14,
    color: "#FAF9FB",
  },
  previewSub: {
    fontFamily: theme.font.family.Inter,
    fontSize: 12,
    color: "rgba(250,249,251,0.6)",
    marginTop: 2,
  },
  previewCta: {
    backgroundColor: "#F2C94C",
    borderRadius: 999,
    paddingVertical: 9,
    paddingHorizontal: 16,
  },
  previewCtaText: {
    fontFamily: theme.font.family.InterSemiBold,
    fontSize: 13,
    color: "#0E0A16",
  },
  nowRow: {
    alignItems: "center",
    gap: 12,
    marginBottom: theme.spacing.core[100],
  },
  nowArtwork: {
    width: 44,
    height: 44,
    borderRadius: 6,
    overflow: "hidden",
    backgroundColor: "rgba(255,255,255,0.06)",
  },
  nowArtworkImg: {
    width: "100%",
    height: "100%",
  },
  nowMeta: {
    flex: 1,
    minWidth: 0,
  },
  nowClose: {
    width: 34,
    height: 34,
    alignItems: "center",
    justifyContent: "center",
  },
  nowTitle: {
    fontFamily: theme.font.family.InterSemiBold,
    fontSize: 14,
    color: "#FAF9FB",
  },
  nowSubtitle: {
    fontFamily: theme.font.family.Inter,
    fontSize: 12,
    color: "rgba(250,249,251,0.5)",
    marginTop: 2,
  },
  nowPlaying: {
    fontFamily: theme.font.family.InterBold,
    fontSize: 11,
    letterSpacing: 1.6,
    textTransform: "uppercase",
    color: "rgba(250,249,251,0.6)",
  },
  closeButton: {
    backgroundColor: "#F2C94C",
    borderRadius: 999,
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
    backgroundColor: DARK,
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
}));
