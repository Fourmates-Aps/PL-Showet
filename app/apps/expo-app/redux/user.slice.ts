import { Session } from "@/auth/types";
import { createSlice, PayloadAction } from "@reduxjs/toolkit";
import { PURGE } from "redux-persist";
import * as ExpoNotifications from "expo-notifications";
import { RadioButtonValue } from "@/components/radioGroup/types";

export interface UserState {
  userId: string | null;
  initialized: boolean;
  didCompleteOnboarding: boolean;
  didCompleteFixturesOnboarding: boolean;
  didDisplayDeleteToast: boolean;
  expoPushToken: string | null;
  notificationsPermission: ExpoNotifications.PermissionResponse | null;
  notificationsNudgingDismissed: number | null;
  reviewNudgingLastDisplayed: number | null;
  season: RadioButtonValue | undefined;
}

const initialState: UserState = {
  userId: null,
  initialized: false,
  didCompleteOnboarding: false,
  didCompleteFixturesOnboarding: false,
  didDisplayDeleteToast: false,
  expoPushToken: null,
  notificationsPermission: null,
  notificationsNudgingDismissed: null,
  reviewNudgingLastDisplayed: null,
  season: undefined,
};

const userSlice = createSlice({
  name: "user",
  initialState,
  reducers: {
    setUserId(state, { payload }: PayloadAction<UserState["userId"]>) {
      state.userId = payload;
    },
    setDidCompleteOnboarding(state) {
      state.didCompleteOnboarding = true;
    },
    setDidCompleteFixturesOnboarding(state) {
      state.didCompleteFixturesOnboarding = true;
    },
    setDidDisplayDeleteToast(state) {
      state.didDisplayDeleteToast = true;
    },
    dismissNotificationsNudging(state) {
      state.notificationsNudgingDismissed = new Date().getTime();
    },
    dismissReviewNudging(state) {
      state.reviewNudgingLastDisplayed = new Date().getTime();
    },
    setExpoPushToken(state, { payload }: PayloadAction<UserState["expoPushToken"]>) {
      state.expoPushToken = payload;
    },
    setNotificationsPermission(state, { payload }: PayloadAction<UserState["notificationsPermission"]>) {
      state.notificationsPermission = payload;
    },
    setSeason(state, { payload }: PayloadAction<UserState["season"]>) {
      state.season = payload;
    },
  },
  selectors: {
    selectDidCompleteOnboarding: (state) => !!state.didCompleteOnboarding,
    selectDidCompleteFixturesOnboarding: (state) => !!state.didCompleteFixturesOnboarding,
    selectDidDisplayDeleteToast: (state) => !!state.didDisplayDeleteToast,
    selectInitialized: (state) => state.initialized,
    selectUserId: (state) => state.userId,
    selectIsSignedIn: (state) => !!state.userId,
    selectExpoPushToken: (state) => state.expoPushToken,
    selectNotificationsPermission: (state) => state.notificationsPermission,
    selectNotificationsPermissionGranted: (state) => state.notificationsPermission?.granted ?? false,
    selectNotificationsPermissionCanAskAgain: (state) => state.notificationsPermission?.canAskAgain ?? false,
    selectNotificationsNudgingDismissed: (state) => state.notificationsNudgingDismissed,
    selectReviewNudgingLastDisplayed: (state) => state.reviewNudgingLastDisplayed,
    selectSeason: (state) => state.season,
  },
  extraReducers: (builder) => {
    builder.addCase(PURGE, () => {
      return initialState;
    });
  },
});

export const { actions: userActions, reducer: userReducer, selectors: userSelectors } = userSlice;
