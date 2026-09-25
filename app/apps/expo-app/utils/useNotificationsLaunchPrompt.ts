import { useEffect } from "react";
import * as ExpoNotifications from "expo-notifications";
import { useDispatch } from "@/redux";
import { userActions } from "@/redux/user.slice";
import { log } from "@/logging";

/**
 * Asks for notification permission once, on first launch.
 *
 * Until this existed the app never asked at all. `registerDevicePushToken` (run
 * after sign-in) reads `getPermissionsAsync()` and gives up when it is not
 * granted, and the only place that actually called `requestPermissionsAsync`
 * was the Settings → Notifikationer screen. A fresh install therefore had no
 * permission, so no Expo push token was ever stored and the device received
 * nothing — even though the backend was sending fine.
 *
 * Asking is a no-op after the first answer: the OS only shows its dialog while
 * the status is `undetermined`, and `canAskAgain` goes false once denied, so
 * this never nags. The permission response is mirrored into redux because the
 * nudge banner and the settings screen both read it from there.
 *
 * The token itself is registered separately, after sign-in, since it is stored
 * against a user id that does not exist yet at launch.
 */
export function useNotificationsLaunchPrompt() {
  const dispatch = useDispatch();

  useEffect(() => {
    let cancelled = false;

    (async () => {
      try {
        const current = await ExpoNotifications.getPermissionsAsync();
        if (cancelled) return;

        dispatch(userActions.setNotificationsPermission(current));

        /* Already answered — either granted, or denied at OS level where asking
           again is not permitted. Nothing to do. */
        if (current.granted || !current.canAskAgain) return;

        const response = await ExpoNotifications.requestPermissionsAsync();
        if (cancelled) return;

        dispatch(userActions.setNotificationsPermission(response));
      } catch (error) {
        /* A simulator without push support, or a device that refuses the
           request, must not stop the app from starting. */
        log(`[useNotificationsLaunchPrompt]: ${error}`);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [dispatch]);
}
