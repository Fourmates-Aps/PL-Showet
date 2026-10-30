import { Content } from "@/components/content/types";
import { createSlice, PayloadAction } from "@reduxjs/toolkit";
import { PURGE } from "redux-persist";

/** Selectable playback rates (Spotify/Apple-Podcasts parity). */
export const PLAYBACK_SPEEDS = [0.8, 1, 1.2, 1.5, 1.75, 2] as const;

export interface MediaPlayerState {
  media: Content | null;
  currentTime: Record<number, number>;
  /** Playback rate, persisted as a user preference. */
  speed: number;
  /** Autoplay queue (e.g. the rest of a show's episodes). */
  queue: Content[];
  queueIndex: number;
}

const initialState: MediaPlayerState = {
  media: null,
  currentTime: {},
  speed: 1,
  queue: [],
  queueIndex: 0,
};

const mediaPlayerSlice = createSlice({
  name: "mediaPlayer",
  initialState,
  reducers: {
    load(state, { payload: data }: PayloadAction<Content>) {
      state.media = data;
    },
    /* Closing the player keeps the position. This used to write -1, which made
       the X button mean "forget where I was" while merely navigating away
       remembered it — two ways out of the same screen with opposite results.
       Both now resume; `resumePositionFor` decides whether a stored second is
       worth returning to. */
    stop(state) {
      state.media = null;
      state.queue = [];
      state.queueIndex = 0;
    },
    setCurrentTime(state, { payload }: PayloadAction<number>) {
      if (!state.media?.id) return;
      state.currentTime[state.media.id] = payload;
    },
    /* The same map, addressed by id rather than by "whatever is loaded". The
       public players never dispatch `load`, so `state.media` is null for them
       and `setCurrentTime` above would silently drop every write. */
    setPositionFor(state, { payload }: PayloadAction<{ id: number; time: number }>) {
      state.currentTime[payload.id] = payload.time;
    },
    setSpeed(state, { payload }: PayloadAction<number>) {
      state.speed = payload;
    },
    setQueue(state, { payload }: PayloadAction<{ queue: Content[]; index: number }>) {
      state.queue = payload.queue;
      state.queueIndex = payload.index;
    },
    setQueueIndex(state, { payload }: PayloadAction<number>) {
      state.queueIndex = payload;
    },
  },
  selectors: {
    selectCurrentlyPlaying: (state) => state.media,
    selectCurrentlyPlayingId: (state) => state.media?.id ?? null,
    selectCurrentlyPlayingTitle: (state) => state.media?.title,
    selectCurrentlyPlayingCollection: (state) => state.media?.collection,
    selectCurrentTime: (state) => (state.media?.id ? state.currentTime[state.media.id] : null),
    // Defaults guard against redux-persist rehydrating state saved before these
    // fields existed (undefined speed → HTMLMediaElement.playbackRate throws;
    // undefined queue → index access throws).
    selectSpeed: (state) => state.speed ?? 1,
    selectQueue: (state) => state.queue ?? [],
    selectQueueIndex: (state) => state.queueIndex ?? 0,
    /** The episode that should autoplay after the current one (or null). */
    selectNextInQueue: (state) => (state.queue ?? [])[(state.queueIndex ?? 0) + 1] ?? null,
  },
  extraReducers: (builder) => {
    builder.addCase(PURGE, () => {
      return initialState;
    });
  },
});

export const { actions: mediaPlayerActions, reducer: mediaPlayerReducer, selectors: mediaPlayerSelectors } = mediaPlayerSlice;
