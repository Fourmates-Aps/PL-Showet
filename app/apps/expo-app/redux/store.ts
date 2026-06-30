import AsyncStorage from "@react-native-async-storage/async-storage";
import { configureStore } from "@reduxjs/toolkit";
import { combineReducers } from "redux";
import { FLUSH, PAUSE, PERSIST, PURGE, REGISTER, REHYDRATE, persistReducer, persistStore } from "redux-persist";
import { userReducer } from "./user.slice";
import { mediaPlayerReducer } from "./mediaPlayer.slice";
import devToolsEnhancer from "redux-devtools-expo-dev-plugin";
import { loggerMiddleware } from "./middleware/logger";

const rootPersistConfig = {
  key: "root",
  storage: AsyncStorage,
  // blacklist: [],
};

const userPersistConfig = {
  key: "user",
  storage: AsyncStorage,
  blacklist: ["season"],
};

const mediaPlayerPersistConfig = {
  key: "mediaPlayer",
  storage: AsyncStorage,
  blacklist: ["media"],
};

const rootReducer = combineReducers({
  user: persistReducer(userPersistConfig, userReducer),
  mediaPlayer: persistReducer(mediaPlayerPersistConfig, mediaPlayerReducer),
});

const persistedReducer = persistReducer(rootPersistConfig, rootReducer);

export const store = configureStore({
  reducer: persistedReducer,
  middleware: (getDefaultMiddleware) =>
    getDefaultMiddleware({
      serializableCheck: {
        warnAfter: 128,
        ignoredActions: [FLUSH, REHYDRATE, PAUSE, PERSIST, PURGE, REGISTER], // Required for redux-persist to avoid warnings
      },
      immutableCheck: {
        warnAfter: 128,
      },
    }),
  devTools: false,
  enhancers: (getDefaultEnhancers) => getDefaultEnhancers().concat(devToolsEnhancer(), loggerMiddleware),
});

export const persistor = persistStore(store);

// Infer the `RootState` and `AppDispatch` types from the store itself
// export type RootState = ReturnType<typeof store.getState>;
export type RootState = ReturnType<typeof rootReducer>;

// Inferred type: {posts: PostsState, comments: CommentsState, users: UsersState}
export type AppDispatch = typeof store.dispatch;
