import { useDispatch, useSelector } from "@/redux";
import { mediaPlayerActions, mediaPlayerSelectors } from "@/redux/mediaPlayer.slice";
import { RootState, store } from "@/redux/store";
import { publicContenttypeSchema } from "auth/supabase/database.schemas";
import { motion } from "@/theme/motion";
import { track } from "@/tracking";
import { isAndroid, isIOS } from "@/utils/isIOS";
import { useSubscribe } from "@/services/subscription/useSubscribe";
import { useIsMember } from "@/utils/useUserProfile";
import { resumePositionFor } from "@/utils/playbackPosition";
import { wait } from "@/utils/wait";
import { BottomSheetMethods } from "@gorhom/bottom-sheet/lib/typescript/types";
import { createContext, RefObject, useCallback, useContext, useEffect, useRef, useState } from "react";
import Orientation from "react-native-orientation-locker";
import {
  OnAudioFocusChangedData,
  OnBufferData,
  OnExternalPlaybackChangeData,
  OnLoadData,
  OnPictureInPictureStatusChangedData,
  OnPlaybackStateChangedData,
  OnProgressData,
  OnVideoErrorData,
  ReactVideoProps,
  VideoRef,
} from "react-native-video";
import { z } from "zod";
import { Content } from "../content/types";
import {
  getPlayServicesState,
  getSessionManager,
  showPlayServicesErrorDialog,
  CastState,
  Device,
  MediaPlayerState,
  PlayServicesState,
  RemoteMediaClient,
  useCastDevice,
  useCastState,
  useDevices,
  useRemoteMediaClient,
} from "./ChromecastClient";
import { requiresSignedToken, resolvePlayback } from "@/utils/getPlaybackUri";
import { getPlaybackToken } from "@/services/mux/getPlaybackToken";
import { getChromecastMediaInfo } from "@/utils/getChromecastMediaInfo";
import { getChromecastMediaMetadata } from "@/utils/getChromecastMediaMetadata";
import { uniqBy } from "lodash";
import { log } from "@/logging";

export type MediaType = z.infer<typeof publicContenttypeSchema>;

/** Non-members hear the first {@link PREVIEW_SECONDS}s of premium audio, then hit
 *  the paywall — same UX as the website. Client-side cap (see the preview
 *  enforcement note in api/content.ts). */
export const PREVIEW_SECONDS = 30;

/** Optional playback context: autoplay flag + the list to queue up after this item. */
// `expand` opens the full-screen player on load (web); native ignores it (the
// bottom sheet handles its own snap points). Kept in the shared type so the
// web episode page's `load(episode, { expand: true })` type-checks.
export type LoadOptions = { autoPlay?: boolean; queue?: Content[]; index?: number; expand?: boolean; audioOnly?: boolean };

export type ChromecastContextType = {
  device: Device | null;
  devices: Device[];
  state?: CastState | null;
  isCasting: boolean;
  isConnecting: boolean;
  hasDevices: boolean;
  connectingDeviceId: string | null;
  startCasting: (deviceId: Device["deviceId"]) => void;
  stopCasting: () => void;
};

export type MediaPlayerContextType = {
  bottomSheetRef: RefObject<BottomSheetMethods | null> | null;
  Chromecast: ChromecastContextType;
  collapse: () => void;
  currentTimeRef: RefObject<number>;
  enterFullscreen: () => void;
  expand: () => void;
  load: (media: Content, options?: LoadOptions) => void;
  isLoading: boolean;
  isFullscreen: boolean;
  isOpen: boolean;
  isPeeking: boolean;
  isPlaying: boolean;
  isSeekingRef: RefObject<boolean>;
  isVideo: boolean;
  /** True while a non-member is hearing the 30s preview of a premium episode. */
  isPreviewLocked: boolean;
  /** True once that preview has run out and playback has been stopped. */
  previewEnded: boolean;
  /** Opens the paywall from the preview banner. */
  unlockPreview: () => void;
  prefersContentType: MediaType;
  onChangeIndex: (index: number) => void;
  pause: () => void;
  play: () => void;
  props: ReactVideoProps;
  seek: (time: number) => void;
  setCurrentTime: (time: number) => void;
  setPrefersContentType: (type: MediaType) => void;
  shouldPlayOnLoadRef: RefObject<boolean>;
  speed: number;
  setSpeed: (speed: number) => void;
  setSleepTimer: (minutes: number) => void;
  stop: () => void;
  togglePlay: () => void;
  videoRef: RefObject<VideoRef | null> | null;
};

export const MediaPlayerContext = createContext<MediaPlayerContextType>({
  bottomSheetRef: null,
  collapse: () => {},
  Chromecast: {
    device: null,
    devices: [],
    state: null,
    isCasting: false,
    isConnecting: false,
    hasDevices: false,
    connectingDeviceId: null,
    startCasting: () => {},
    stopCasting: () => {},
  },
  currentTimeRef: { current: 0 },
  enterFullscreen: () => {},
  expand: () => {},
  load: () => {},
  isLoading: false,
  isFullscreen: false,
  isOpen: false,
  isPeeking: false,
  isPlaying: false,
  isSeekingRef: { current: false },
  isVideo: false,
  isPreviewLocked: false,
  previewEnded: false,
  unlockPreview: () => {},
  onChangeIndex: () => {},
  prefersContentType: "Audio",
  pause: () => {},
  play: () => {},
  props: {},
  seek: () => {},
  setCurrentTime: () => {},
  setPrefersContentType: () => {},
  shouldPlayOnLoadRef: { current: false },
  speed: 1,
  setSpeed: () => {},
  setSleepTimer: () => {},
  stop: () => {},
  togglePlay: () => {},
  videoRef: null,
});

export const useMediaPlayer = () => useContext(MediaPlayerContext);

const bottomSheetAnimationConfig = {
  duration: motion.duration.mediaPlayer.playState,
  easing: motion.easing.mediaPlayer.playState,
};

export const MediaPlayerProvider = ({ children }: { children: React.ReactNode }) => {
  const dispatch = useDispatch();
  const videoRef = useRef<VideoRef>(null);
  const bottomSheetRef = useRef<BottomSheetMethods>(null);
  const progressUpdateInterval = 1000;
  const [currentIndex, setCurrentIndex] = useState(0);
  /* Two stops now: 0 is the dock, 1 is the full player. `isPeeking` used to mean
     the middle stop that lifted a title strip above the tab bar; with the dock
     replacing that, it is simply "collapsed but visible". */
  const isPeeking = currentIndex === 0;
  const isOpen = currentIndex === 1;
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [isControlsVisible, setIsControlsVisible] = useState(false);
  /* Video is the default: an episode with a video track opens on the TV tab.
     Non-entitled viewers are handled by `mayPlayVideo` below, not here, so the
     preference can stay a plain preference. */
  const [prefersContentType, setPrefersContentTypeState] = useState<MediaType>("Video");
  const [previewEnded, setPreviewEnded] = useState(false);
  const [connectingDeviceId, setConnectingDeviceId] = useState<string | null>(null);
  const isSeekingRef = useRef(false);
  const shouldPlayOnLoadRef = useRef(false);
  const sleepTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const currentTimeRef = useRef(0);
  const isMember = useIsMember();
  const subscribe = useSubscribe();
  const media = useSelector(mediaPlayerSelectors.selectCurrentlyPlaying);
  const speed = useSelector(mediaPlayerSelectors.selectSpeed);
  const setSpeed = useCallback((value: number) => dispatch(mediaPlayerActions.setSpeed(value)), [dispatch]);
  /* The paywall check used to live only in `setPrefersContentType`, which was
     enough while the default was Audio — reaching video required a tap. With
     Video as the default nobody taps, so the same rule has to hold here too, or
     a non-member would be handed the public video url for a `video_premium`
     episode. Members and ungated episodes are unaffected: this only ever
     subtracts, and it subtracts exactly what the setter already refuses. */
  const mayPlayVideo = !(media?.video_premium || media?.premium) || isMember;
  /* `content_type === "Video"` is the episode's DEFAULT track, not a lock. It
     used to short-circuit this whole expression, so on a Video episode `isVideo`
     was true no matter what — the Audio tab highlighted, the preference was
     stored, and nothing switched. An explicit Audio choice has to win.

     Only ever subtracts video, so it cannot open a paywall: audio is the less
     gated track, and the preview cap and `resolvePlayback` are unchanged. */
  const isVideo =
    prefersContentType === "Audio"
      ? false
      : media?.content_type === "Video" || (prefersContentType === "Video" && !!media?.video_playback_id && mayPlayVideo);

  /* Whatever reached the player, a non-member only ever gets the preview window.
     This is the last line of defence: even if an upstream guard were bypassed,
     a premium track cannot play in full here. */
  const isPreviewLocked = !isMember && !!media?.premium;
  const unlockPreview = useCallback(() => subscribe({ source: "media_player" }), [subscribe]);

  /* Per-episode video paywall: audio is free, video is members-only when video_premium.
     `premium` is checked too — a non-member inside an audio preview must not be
     able to switch to the video track and watch it in full. */
  const setPrefersContentType = useCallback(
    (type: MediaType) => {
      if (type === "Video" && (media?.video_premium || media?.premium) && !isMember) {
        subscribe({ source: "media_player" });
        return;
      }
      setPrefersContentTypeState(type);
    },
    [media, isMember, subscribe],
  );

  /* Chromecast */
  const chromecastClient = useRemoteMediaClient();
  const chromecastSession = getSessionManager();
  const state = useCastState();
  const device = useCastDevice();
  const deviceList = useDevices();
  const isConnecting = state === CastState.CONNECTING;
  const isCasting = state === CastState.CONNECTED;

  /* Bottom Sheet */
  const expand = () => bottomSheetRef.current?.snapToIndex(1, bottomSheetAnimationConfig);
  const collapse = () => bottomSheetRef.current?.collapse(bottomSheetAnimationConfig);
  const onChangeIndex = (index: number) => {
    setCurrentIndex(index);
  };

  /* Video */
  const play = async () => {
    /* A spent preview cannot resume — it would advance a quarter of a second and
       be stopped again by onProgress.

       This used to offer the paywall instead. With in-app purchase gone,
       `unlockPreview` is a no-op, so that branch returned without ever starting
       playback and the play button became the dead tap the old comment was
       written to prevent. Restart the preview from the beginning instead: it is
       the only thing left that a tap here can honestly do. */
    if (isPreviewLocked && previewEnded) {
      setPreviewEnded(false);
      seek(0);
    }

    setIsPlaying(true);
    videoRef.current?.resume();
    chromecastClient?.play();
  };

  const pause = () => {
    setIsPlaying(false);
    videoRef.current?.pause();
    chromecastClient?.pause();
  };

  const stop = () => {
    setIsPlaying(false);
    dispatch(mediaPlayerActions.stop());
    collapse();
    chromecastClient?.stop();
  };

  /** Pause playback after `minutes` (0 cancels a pending timer). */
  const setSleepTimer = (minutes: number) => {
    if (sleepTimeoutRef.current) {
      clearTimeout(sleepTimeoutRef.current);
      sleepTimeoutRef.current = null;
    }
    if (minutes > 0) {
      sleepTimeoutRef.current = setTimeout(() => {
        pause();
        sleepTimeoutRef.current = null;
      }, minutes * 60_000);
    }
  };

  useEffect(
    () => () => {
      if (sleepTimeoutRef.current) clearTimeout(sleepTimeoutRef.current);
    },
    [],
  );

  const load = async (media: Content, options?: LoadOptions) => {
    const autoPlay = options?.autoPlay ?? true;

    /* Mirrors the website: premium *audio* opens as a 30s preview, premium video
       still routes straight to the paywall. Native plays the audio track unless
       the episode is video-typed, so that — rather than the mere presence of a
       video track — is the split here. Casting is excluded as well, because the
       cap lives in this player and cannot be enforced on the receiver. */
    const isPreview = !!media.premium && !isMember;
    const blockedAsVideo = isPreview && media.content_type === "Video";
    const blockedAsCast = isPreview && isCasting;
    const isNotAllowedToPlay = blockedAsVideo || blockedAsCast;

    track("CONTENT_PLAY_ATTEMPT", {
      success: !isNotAllowedToPlay,
      preview: isPreview,
      ...media,
    });

    if (isNotAllowedToPlay) {
      subscribe({
        source: "media_player",
      });
      return;
    }

    setPreviewEnded(false);
    dispatch(mediaPlayerActions.load(media));
    /* Populate the autoplay queue from the list the item was played from. */
    if (options?.queue) {
      const index = options.index ?? options.queue.findIndex((q) => q.id === media.id);
      dispatch(mediaPlayerActions.setQueue({ queue: options.queue, index: index < 0 ? 0 : index }));
    }
    shouldPlayOnLoadRef.current = autoPlay;

    if (isCasting && chromecastClient) {
      loadChromecast(chromecastClient, media);
    }

    if (!isCasting) {
      await wait(650);
      expand();
    }
  };

  const seek = (time?: number) => {
    if (typeof time !== "number") return;

    /* In preview the timeline is clamped to the 30s window. */
    const target = isPreviewLocked ? Math.min(time, PREVIEW_SECONDS) : time;

    videoRef.current?.seek(target);

    setCurrentTime(target);
    chromecastClient?.seek({ position: target });

    /* Scrubbing back inside the window resumes the preview. */
    if (isPreviewLocked && target < PREVIEW_SECONDS) setPreviewEnded(false);
  };

  const onAudioFocusChanged = (event: OnAudioFocusChangedData) => {
    if (event.hasAudioFocus) {
      play();
    } else {
      pause();
    }
  };

  const onLoadStart = () => {
    setIsLoading(shouldPlayOnLoadRef.current);
  };

  const onLoad = (data?: OnLoadData) => {
    const state = store.getState() as RootState;
    const { id } = state.mediaPlayer.media ?? {};

    if (!id) return;

    setIsLoading(false);

    /* Pick up where this episode was left. `resumePositionFor` returns null for
       a position not worth returning to — barely started, or so near the end
       that the episode counts as finished — and the player then starts at 0.
       The duration only arrives with this event, which is why the check lives
       here rather than in `load`. */
    const resumeAt = resumePositionFor(state.mediaPlayer.currentTime[id], data?.duration);

    if (resumeAt !== null) seek(resumeAt);

    if (shouldPlayOnLoadRef?.current || isPlaying) {
      play();
    }
  };

  const onReadyForDisplay = () => {
    setIsLoading(false);
  };

  const onError = (err: OnVideoErrorData) => {
    console.error(JSON.stringify(err));
    // toast(true, 'error: ' + JSON.stringify(err));
  };

  const onBuffer = (param: OnBufferData) => {
    setIsLoading(param.isBuffering);
  };

  const onPlaybackStateChanged = useCallback((state: OnPlaybackStateChangedData) => {
    setIsLoading(false);
    isSeekingRef.current = state.isSeeking;

    if (state.isSeeking) return;

    setIsPlaying(state.isPlaying);
  }, []);

  const onExternalPlaybackChange = (event: OnExternalPlaybackChangeData) => {
    setIsPlaying(event.isExternalPlaybackActive);
  };

  const togglePlay = () => {
    if (isPlaying) {
      pause();
    } else {
      play();
    }
  };

  const setCurrentTime = useCallback(
    (time: number) => {
      dispatch(mediaPlayerActions.setCurrentTime(time));
      currentTimeRef.current = time;
    },
    [dispatch],
  );

  const enterFullscreen = () => videoRef.current?.presentFullscreenPlayer();
  const exitFullscreen = () => videoRef.current?.dismissFullscreenPlayer();

  const onFullscreenPlayerDidPresent = () => {
    collapse();
    setIsFullscreen(true);

    if (isAndroid) {
      Orientation.lockToLandscape();
      setIsControlsVisible(true);
    }
  };

  const onFullscreenPlayerWillDismiss = () => {
    if (isAndroid) {
      Orientation.lockToPortrait();
      setIsControlsVisible(false);
    }
  };

  const onEnd = () => {
    /* A non-member is not streaming the episode — `resolvePlayback` hands them
       a real 30-second preview CLIP, so the file genuinely ends at the preview
       boundary and `onEnd` fires there.

       The cap in `onProgress` is therefore almost never what stops playback:
       progress ticks land just under PREVIEW_SECONDS (29.75s on a 250ms
       interval), `currentTime >= PREVIEW_SECONDS` stays false, and the media
       ends first. Control fell straight through to the queue below — which is
       why a signed-in free user saw the episode jump to the next one, or the
       player close when there was no next, and never saw the lock at all. The
       signed-out player never had this bug because its own `onEnd` only pauses.

       So: treat the end of a locked preview as the boundary itself, and do not
       advance the queue or stop the player. */
    if (isPreviewLocked) {
      pause();
      setCurrentTime(PREVIEW_SECONDS);
      setPreviewEnded(true);
      return;
    }

    /* Autoplay the next episode in the queue, else stop. */
    const { queue, queueIndex } = (store.getState() as RootState).mediaPlayer;
    const next = queue[queueIndex + 1];

    if (next) {
      dispatch(mediaPlayerActions.setQueueIndex(queueIndex + 1));
      load(next);
    } else {
      stop();
    }

    exitFullscreen();
  };

  const onFullscreenPlayerDidDismiss = () => {
    setIsFullscreen(false);
  };

  const onPictureInPictureStatusChanged = (status: OnPictureInPictureStatusChangedData) => {
    if (isIOS || status.isActive) return;

    enterFullscreen();
  };

  const onProgress = (data: OnProgressData) => {
    /* Fixes slider flicker when loading new media */
    if (data.currentTime < 1) return;

    /* Fixes flicker when seeking */
    if (isSeekingRef?.current) return;

    /* End of a non-member's preview: stop on the boundary and let the player
       surface the paywall prompt, as the site's player does. */
    if (isPreviewLocked && data.currentTime >= PREVIEW_SECONDS) {
      pause();
      videoRef.current?.seek(PREVIEW_SECONDS);
      setCurrentTime(PREVIEW_SECONDS);
      setPreviewEnded(true);
      return;
    }

    setCurrentTime(data.currentTime);
  };

  const loadChromecast = useCallback(
    async (client: RemoteMediaClient, media: Content | null) => {
      if (!client || !media) return;

      /* `force`: a cast is signed once, at load, and the receiver keeps fetching
         segments for as long as it plays — with no way to re-sign mid-session.
         Starting from a cached token that is nearly expired would cut the cast
         off partway through, so always begin with a full-lifetime one. */
      const token = requiresSignedToken(media, isVideo)
        ? ((await getPlaybackToken(media.id, isVideo ? "video" : "audio", { force: true })) ?? undefined)
        : undefined;

      const contentUrl = resolvePlayback(media, { video: isVideo, token, entitled: isMember }).url;
      const mediaInfo = getChromecastMediaInfo(isVideo);
      const metadata = getChromecastMediaMetadata(media);

      try {
        client.loadMedia({
          mediaInfo: { contentUrl, metadata, ...mediaInfo },
          startTime: currentTimeRef.current,
          autoplay: true,
        });
      } catch (error) {
        log("Error loading media: ", { error });
      }
    },
    [media, isVideo],
  );

  const startCasting = async (deviceId: Device["deviceId"]) => {
    if (!chromecastClient) {
      await chromecastSession.startSession(deviceId);
      setConnectingDeviceId(deviceId);
      return;
    }

    loadChromecast(chromecastClient, media);
  };

  const stopCasting = async () => {
    const mediaStatus = await chromecastClient?.getMediaStatus();
    const isPlaying = mediaStatus?.playerState === MediaPlayerState.PLAYING;

    await chromecastSession.endCurrentSession();

    if (isPlaying) {
      videoRef?.current?.resume();
      setIsPlaying(true);
    } else {
      videoRef?.current?.pause();
      setIsPlaying(false);
    }
  };

  useEffect(() => {
    const chromecastProgressListener = chromecastClient?.onMediaProgressUpdated((progress) => {
      if (!progress) return;

      setCurrentTime(progress);
    });

    const chromecastMediaStatusListener = chromecastClient?.onMediaStatusUpdated((status) => {
      if (!status || !status.playerState) {
        return;
      }

      const state = status.playerState;

      setIsLoading(state === MediaPlayerState.LOADING);

      if (![MediaPlayerState.PLAYING, MediaPlayerState.PAUSED].includes(state)) {
        return;
      }

      setIsPlaying(state === MediaPlayerState.PLAYING);
    });

    return () => {
      chromecastProgressListener?.remove();
      chromecastMediaStatusListener?.remove();
    };
  }, [chromecastClient, setCurrentTime, setIsPlaying]);

  useEffect(() => {
    const started = chromecastSession.onSessionStarted((session) => {
      setConnectingDeviceId(null);

      if (!session?.client) return;

      loadChromecast(session.client, media);
    });

    return () => {
      started.remove();
    };
  }, [chromecastSession, loadChromecast, media]);

  useEffect(() => {
    /* Handles native Android error dialogs */
    getPlayServicesState().then((state) => {
      if (state && state !== PlayServicesState.SUCCESS) showPlayServicesErrorDialog(state);
    });
  }, []);

  /* Bug on Android displaying same device multiple times */
  const devices = uniqBy(deviceList, "deviceId");
  const hasDevices = devices.length > 0;

  return (
    <MediaPlayerContext.Provider
      value={{
        bottomSheetRef,
        collapse,
        currentTimeRef,
        enterFullscreen,
        expand,
        isLoading,
        isFullscreen,
        isOpen,
        isPeeking,
        isPlaying,
        isSeekingRef,
        isVideo,
        isPreviewLocked,
        previewEnded,
        unlockPreview,
        load,
        onChangeIndex,
        stop,
        pause,
        play,
        seek,
        setCurrentTime,
        setPrefersContentType,
        /* The toggle is the only consumer, so hand it what is actually playing.
           Without this it would sit on "Video" while a non-member hears the
           audio of a gated episode — tapping it still opens the paywall. */
        prefersContentType: mayPlayVideo ? prefersContentType : "Audio",
        shouldPlayOnLoadRef,
        speed,
        setSpeed,
        setSleepTimer,
        togglePlay,
        videoRef,
        Chromecast: {
          device,
          devices,
          state,
          connectingDeviceId,
          startCasting,
          stopCasting,

          /* Derived from `state === CastState.CONNECTED` */
          isCasting,

          /* Derived from `state === CastState.CONNECTING` */
          isConnecting,

          /* Derived from `devices.length > 0` */
          hasDevices,
        },
        props: {
          onAudioFocusChanged,
          onBuffer,
          onLoadStart,
          onPlaybackStateChanged,
          onReadyForDisplay,
          onLoad,
          onError,
          onEnd,
          onProgress,
          onPictureInPictureStatusChanged,
          onFullscreenPlayerDidPresent,
          onFullscreenPlayerWillDismiss,
          onFullscreenPlayerDidDismiss,
          onExternalPlaybackChange,
          progressUpdateInterval,
          controls: isControlsVisible,
          rate: speed,
        },
      }}
    >
      {children}
    </MediaPlayerContext.Provider>
  );
};
