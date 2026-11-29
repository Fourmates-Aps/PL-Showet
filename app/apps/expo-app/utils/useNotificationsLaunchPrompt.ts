import { useEffect } from "react";
import { AppState } from "react-native";
import * as ExpoNotifications from "expo-notifications";
import { useDispatch } from "@/redux";
import { userActions } from "@/redux/user.slice";
import { useNotificationsPermission } from "@/utils/useNotificationsPermission";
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
  const { checkPermissions } = useNotificationsPermission();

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

  /**
   * Re-read the permission every time the app comes back to the foreground, and
   * register or drop the push token when the answer has changed.
   *
   * Without this, turning notifications on in the OS Settings app did nothing.
   * The only other re-check lives on Settings → Notifikationer behind a
   * `useFocusEffect`, so coming back from the system settings screen left redux
   * holding the old answer and — because the token is only ever synced from
   * `handlePermissionResponse` — no Expo push token was registered. The device
   * looked permitted and still received nothing. That is the exact path the
   * home-screen permission bar takes once the OS refuses to show its dialog
   * again (`canAskAgain: false`), which is any device where the question has
   * been answered before.
   *
   * `checkPermissions` only writes a token when `granted` actually flips, so a
   * foreground with no change costs one `getPermissionsAsync` and no network.
   * A signed-out user throws "No user id" inside `syncPushToken`, which already
   * catches and logs it.
   */
  useEffect(() => {
    const subscription = AppState.addEventListener("change", (state) => {
      if (state !== "active") return;
      checkPermissions();
    });

    return () => subscription.remove();
  }, [checkPermissions]);
}
