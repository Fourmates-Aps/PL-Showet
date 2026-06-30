import { Content } from "@/components/content/types";
import { createSlice, PayloadAction } from "@reduxjs/toolkit";
import { PURGE } from "redux-persist";

export interface MediaPlayerState {
  media: Content | null;
  currentTime: Record<number, number>;
}

const initialState: MediaPlayerState = {
  media: null,
  currentTime: {},
};

const mediaPlayerSlice = createSlice({
  name: "mediaPlayer",
  initialState,
  reducers: {
    load(state, { payload: data }: PayloadAction<Content>) {
      state.media = data;
    },
    stop(state) {
      if (!state.media?.id) return;
      Object.assign(state.currentTime, { [state.media.id]: -1 });

      state.media = null;
    },
    setCurrentTime(state, { payload }: PayloadAction<number>) {
      if (!state.media?.id) return;
      state.currentTime[state.media.id] = payload;
    },
  },
  selectors: {
    selectCurrentlyPlaying: (state) => state.media,
    selectCurrentlyPlayingId: (state) => state.media?.id ?? null,
    selectCurrentlyPlayingTitle: (state) => state.media?.title,
    selectCurrentlyPlayingCollection: (state) => state.media?.collection,
    selectCurrentTime: (state) => (state.media?.id ? state.currentTime[state.media.id] : null),
  },
  extraReducers: (builder) => {
    builder.addCase(PURGE, () => {
      return initialState;
    });
  },
});

export const { actions: mediaPlayerActions, reducer: mediaPlayerReducer, selectors: mediaPlayerSelectors } = mediaPlayerSlice;
