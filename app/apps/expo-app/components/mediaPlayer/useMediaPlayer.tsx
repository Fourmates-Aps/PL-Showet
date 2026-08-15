import { useDispatch, useSelector } from "@/redux";
import { mediaPlayerActions, mediaPlayerSelectors } from "@/redux/mediaPlayer.slice";
import { RootState, store } from "@/redux/store";
import { publicContenttypeSchema } from "auth/supabase/database.schemas";
import { motion } from "@/theme/motion";
import { track } from "@/tracking";
import { isAndroid, isIOS } from "@/utils/isIOS";
import { useSubscribe } from "@/services/subscription/useSubscribe";
import { useIsMember } from "@/utils/useUserProfile";
import { wait } from "@/utils/wait";
import { BottomSheetMethods } from "@gorhom/bottom-sheet/lib/typescript/types";
import { createContext, RefObject, useCallback, useContext, useEffect, useRef, useState } from "react";
import Orientation from "react-native-orientation-locker";
import {
  OnAudioFocusChangedData,
  OnBufferData,
  OnExternalPlaybackChangeData,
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
import { getPlaybackUrl, requiresSignedToken } from "@/utils/getPlaybackUri";
import { getPlaybackToken } from "@/services/mux/getPlaybackToken";
import { getChromecastMediaInfo } from "@/utils/getChromecastMediaInfo";
import { getChromecastMediaMetadata } from "@/utils/getChromecastMediaMetadata";
import { uniqBy } from "lodash";
import { log } from "@/logging";

export type MediaType = z.infer<typeof publicContenttypeSchema>;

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
  const isPeeking = currentIndex === 1;
  const isOpen = currentIndex === 2;
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [isControlsVisible, setIsControlsVisible] = useState(false);
  const [prefersContentType, setPrefersContentTypeState] = useState<MediaType>("Audio");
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
  const isVideo = media?.content_type === "Video" || (prefersContentType === "Video" && !!media?.video_playback_id);

  /* Per-episode video paywall: audio is free, video is members-only when video_premium. */
  const setPrefersContentType = useCallback(
    (type: MediaType) => {
      if (type === "Video" && media?.video_premium && !isMember) {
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
  const expand = () => bottomSheetRef.current?.snapToIndex(2, bottomSheetAnimationConfig);
  const peek = () => bottomSheetRef.current?.snapToIndex(1, bottomSheetAnimationConfig);
  const collapse = () => bottomSheetRef.current?.collapse(bottomSheetAnimationConfig);
  const onChangeIndex = (index: number) => {
    setCurrentIndex(index);
  };

  /* Video */
  const play = async () => {
    if (currentIndex === 0) {
      peek();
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

  useEffect(() => () => {
    if (sleepTimeoutRef.current) clearTimeout(sleepTimeoutRef.current);
  }, []);

  const load = async (media: Content, options?: LoadOptions) => {
    const autoPlay = options?.autoPlay ?? true;
    const isNotAllowedToPlay = media.premium && !isMember;

    track("CONTENT_PLAY_ATTEMPT", {
      success: !isNotAllowedToPlay,
      ...media,
    });

    if (isNotAllowedToPlay) {
      subscribe({
        source: "media_player",
      });
      return;
    }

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

    videoRef.current?.seek(time);

    setCurrentTime(time);
    chromecastClient?.seek({ position: time });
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

  const onLoad = () => {
    const state = store.getState() as RootState;
    const { id } = state.mediaPlayer.media ?? {};

    if (!id) return;

    setIsLoading(false);

    const time = state.mediaPlayer.currentTime[id];

    seek(time);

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

    setCurrentTime(data.currentTime);
  };

  const loadChromecast = useCallback(
    async (client: RemoteMediaClient, media: Content | null) => {
      if (!client || !media) return;

      const token = requiresSignedToken(media, isVideo)
        ? (await getPlaybackToken(media.id, isVideo ? "video" : "audio")) ?? undefined
        : undefined;

      const contentUrl = getPlaybackUrl(media, isVideo, token);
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
        load,
        onChangeIndex,
        stop,
        pause,
        play,
        seek,
        setCurrentTime,
        setPrefersContentType,
        prefersContentType,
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
