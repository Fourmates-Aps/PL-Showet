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
import { LinearGradient } from "expo-linear-gradient";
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
import { requiresSignedToken, resolvePlayback } from "@/utils/getPlaybackUri";
import { useIsMember } from "@/utils/useUserProfile";
import { getPlaybackToken } from "@/services/mux/getPlaybackToken";
import { CastingOverlay } from "./CastingOverlay";
import { Chromecast } from "./Chromecast";
import { ListenElsewhere } from "./ListenElsewhere";
import { ArtworkDisc } from "./ArtworkDisc";
import { PlayerBackdrop } from "./PlayerBackdrop";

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
    isPlaying,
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
    // unlockPreview, // IAP disabled: preview banner CTA commented out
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
        {/* The site's flat radial ground, behind everything including the dock. */}
        <PlayerBackdrop />
        <Dock animatedPosition={animatedPosition} />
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

              {/* The artwork no longer fills this space — it lives in the disc
                  below, as on the site, over the flat ground. Only the casting
                  overlay still belongs here. */}
              {shouldDisplayImage && isCasting && <CastingOverlay />}

              {/* Kept for video only: the scrim buys contrast for the controls
                  over a bright frame. Over the flat ground it would just darken
                  a gradient that is already dark at the bottom. */}
              {shouldDisplayVideo && <LinearGradient colors={SCRIM} locations={SCRIM_STOPS} style={styles.gradient} />}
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

            {/* With a disc to show, the content fills the player so the disc can
                centre itself in the space left between the tabs row and the
                title. Video keeps the old bottom-anchored block, because there
                the frame behind is the subject and the controls belong over its
                lower edge. */}
            <Animated.View style={[styles.content, shouldDisplayImage && styles.contentFill, { transform: [{ translateY: controlsPosition }] }]}>
              <Animated.View style={[shouldDisplayImage && styles.fill, { opacity: controlsOpacity }]}>
                {/* One line at the top of the player: the Audio/Video tabs on
                    the left, "open in a podcast app" on the right. The button
                    right-aligns itself, so an audio-only episode — which has no
                    tabs — still shows it in the same place. */}
                <Row style={styles.tabsRow}>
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

                  <ListenElsewhere contentId={media.id} isPremium={!!media.premium} />
                </Row>

                {/* The site's expanded player: a round artwork disc with its
                    sonar rings and rotating glow, then the title centred under
                    it. Audio only — when a video is playing it fills the frame
                    and a disc on top of it would make no sense. */}
                {shouldDisplayImage && (
                  <View style={styles.discArea}>
                    <ArtworkDisc artwork={artwork} isPlaying={isPlaying} isMember={isMember} size={discSize} />
                  </View>
                )}

                {/* Title and series, centred beneath the disc as the site shows
                    them. The close button is absolutely placed so it cannot pull
                    the centred text off-centre. */}
                <Row style={styles.nowRow}>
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
              {/* IAP disabled: the "Bliv medlem" prompt and its button are
                  commented out. The banner still states that the preview ended,
                  which is a fact about playback rather than a sales prompt. */}
              {previewEnded && (
                <Row style={styles.previewBanner}>
                  <View style={styles.previewCopy}>
                    <Text style={styles.previewTitle}>Forhåndsvisningen er slut</Text>
                    {/* <Text style={styles.previewSub}>Bliv medlem for at høre hele afsnittet.</Text> */}
                  </View>
                  {/* <Pressable style={styles.previewCta} onPress={unlockPreview} accessibilityRole="button">
                    <Text style={styles.previewCtaText}>Bliv medlem</Text>
                  </Pressable> */}
                </Row>
              )}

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

/* The site sizes its artwork disc `clamp(200px, 52vw, 300px)`; this is the same
   rule against the device width. */
const discSize = Math.round(Math.min(300, Math.max(200, dimension.page.width * 0.52)));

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
    justifyContent: "center",
    gap: 12,
    marginTop: theme.spacing.core[125],
    marginBottom: theme.spacing.core[100],
  },
  nowMeta: {
    flex: 1,
    minWidth: 0,
    alignItems: "center",
  },
  /* Taken out of the flow so the title stays centred on the screen rather than
     centred in the space this button leaves over. */
  nowClose: {
    position: "absolute",
    right: 0,
    top: 0,
    width: 34,
    height: 34,
    alignItems: "center",
    justifyContent: "center",
  },
  nowTitle: {
    fontFamily: theme.font.family.InterSemiBold,
    fontSize: 14,
    color: "#FAF9FB",
    textAlign: "center",
  },
  nowSubtitle: {
    fontFamily: theme.font.family.Inter,
    fontSize: 12,
    color: "rgba(250,249,251,0.5)",
    marginTop: 2,
    textAlign: "center",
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
  /* Fills the sheet so the disc has room to centre in. The top padding clears
     the top bar, which is absolutely positioned and would otherwise sit on top
     of the tabs row. */
  contentFill: {
    flex: 1,
    paddingTop: theme.spacing.page.top + theme.spacing.page.insets.top + theme.dimension.core[300] + theme.spacing.core[100],
  },
  fill: {
    flex: 1,
  },
  /* Takes every pixel the tabs row and the title leave over, and centres the
     disc in it — this is what stops the artwork sitting low on the screen with
     a void above it. */
  discArea: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  /* Transparent so `PlayerBackdrop` shows through. It used to be filled with
     DARK because the artwork sat on top of it; now there is nothing to hide,
     and a solid fill here would punch a flat rectangle through the gradient.
     A letterboxed video falls back to the same ground rather than to black. */
  imageContainer: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: dimension.mediaPlayer.imageBottomPosition,
    backgroundColor: "transparent",
  },
  gradient: {
    ...StyleSheet.absoluteFillObject,
    top: 0,
  },
  /* The Audio/Video tabs and the "open in a podcast app" pill, on one line.
     Either can be absent — the pill right-aligns itself, so no placeholder is
     needed to hold its position when the tabs are not there. */
  tabsRow: {
    alignItems: "center",
    /* The tabs and the "open elsewhere" pill are their own band: give them room
       from the artwork row below, so the top of the player does not read as one
       dense block. */
    marginBottom: theme.spacing.core[100],
  },
  /* `center`, not `space-between`: `Controls` renders two flex: 1 groups either
     side of the play button, which is what keeps the play button in the middle
     of the screen and the two skip buttons equidistant from it. Justifying four
     separate buttons across this row is what pushed the play button off centre,
     because the speed toggle made the right side wider than the left. */
  controls: {
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    height: buttonSize,
    /* Separates the transport row from the scrubber above it. Without this the
       buttons sit hard against the progress bar and the lower half of the
       player reads as congested. */
    marginTop: theme.spacing.core[125],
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
