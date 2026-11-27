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
  /* The home screen's permission bar, answered once and never shown again —
     unlike `notificationsNudgingDismissed`, which is a timestamp the old nudge
     re-displayed after 14/28 days. A boolean because the user asked for it to
     disappear for good once the question has been answered either way. */
  notificationsBannerDismissed: boolean;
  /* Set when "Tillad" is tapped AND the OS will still show its dialog; cleared
     by the answer. It is what tells a "no" given to the bar's own dialog (hide
     the bar for good) apart from a "no" given to the first-launch prompt (show
     the bar — that is the whole reason the bar exists).

     Deliberately NOT set on the other thing "Tillad" can do, the Settings
     deep link, because coming back from there unchanged is not an answer. Since
     the dialog resolves within the same tap, this flag now lives for a moment
     rather than across launches; it sits in persisted state because it shares
     this slice, not because it needs to survive anything. */
  notificationsBannerAsked: boolean;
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
  notificationsBannerDismissed: false,
  notificationsBannerAsked: false,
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
    dismissNotificationsBanner(state) {
      state.notificationsBannerDismissed = true;
      state.notificationsBannerAsked = false;
    },
    markNotificationsBannerAsked(state) {
      state.notificationsBannerAsked = true;
    },
    clearNotificationsBannerAsked(state) {
      state.notificationsBannerAsked = false;
    },
    dismissReviewNudging(state) {
      state.reviewNudgingLastDisplayed = new Date().getTime();
    },
    setExpoPushToken(state, { payload }: PayloadAction<UserState["expoPushToken"]>) {
      state.expoPushToken = payload;
    },
    setNotificationsPermission(state, { payload }: PayloadAction<UserState["notificationsPermission"]>) {
      state.notificationsPermission = payload;

      /* Seeing permission GRANTED clears the bar's dismissal, so that turning
         notifications off again later brings it back.

         Without this the flag was one-way: dismiss the bar once and it never
         returned, no matter what happened in the OS settings afterwards. The
         only thing that ever reset it was signing out, which purges this slice
         — which is why the bar reappeared only after a logout and login.

         This reducer is the right place because every path that learns the
         permission funnels through it: the first-launch prompt, the foreground
         re-check in `useNotificationsLaunchPrompt`, the bar's own request, and
         the Settings → Notifikationer screen. */
      if (payload?.granted) {
        state.notificationsBannerDismissed = false;
        state.notificationsBannerAsked = false;
        return;
      }

      /* Not granted, and the bar's own "Tillad" is what led here. `asked` is
         set only when the OS dialog is about to be shown — never on the
         Settings deep-link path, see `handleAllow` — so what arrives here is
         the answer to that dialog and nothing else.

         The mark is spent either way. Whether the bar also retires depends on
         what the answer actually was, and `canAskAgain` is what says: false
         means the OS now considers the question closed, which is what being
         told "no" does to it. Still true means the dialog went away without an
         answer — swiped off, or the app backgrounded underneath it — and an
         unanswered question is not a refusal, so the bar stays and can ask
         again. */
      if (state.notificationsBannerAsked) {
        state.notificationsBannerAsked = false;

        if (payload && !payload.canAskAgain) {
          state.notificationsBannerDismissed = true;
        }
      }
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
    selectNotificationsBannerDismissed: (state) => !!state.notificationsBannerDismissed,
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
