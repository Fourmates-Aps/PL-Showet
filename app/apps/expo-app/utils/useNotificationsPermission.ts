import { UpdateExpoPushTokensProps, useUpdateExpoPushTokens } from "@/api/notifications";
import { log } from "@/logging";
import * as ExpoNotifications from "expo-notifications";
import { useCallback, useRef } from "react";
import { openSettings } from "./openSettings";
import { useDispatch, useSelector } from "@/redux";
import { userActions, userSelectors } from "@/redux/user.slice";

export function useNotificationsPermission() {
  const dispatch = useDispatch();
  const { mutate: updatePushTokens } = useUpdateExpoPushTokens();
  const permission = useSelector(userSelectors.selectNotificationsPermission);
  const expoPushToken = useSelector(userSelectors.selectExpoPushToken);

  const isGrantedRef = useRef(permission?.granted);
  isGrantedRef.current = permission?.granted;

  const getExpoPushToken = useCallback(async () => {
    if (expoPushToken) return expoPushToken;
    
    const { data: token } = await ExpoNotifications.getExpoPushTokenAsync();

    dispatch(userActions.setExpoPushToken(token));

    return token;
  }, [expoPushToken, dispatch]);

  const syncPushToken = useCallback(
    async (method: UpdateExpoPushTokensProps["method"]) => {
      try {
        const token = await getExpoPushToken();

        updatePushTokens({ method, token });
      } catch (error) {
        log(`[useNotificationsPermission]: Error syncing Expo push token with method ${method}: ${error}`);
      }
    },
    [updatePushTokens, getExpoPushToken, dispatch],
  );

  const registerDevicePushToken = async () => {
    const response = await ExpoNotifications.getPermissionsAsync();

    /* Mirror what was just read into redux. This runs on sign-in, and signing
       OUT purges this slice — so without it `notificationsPermission` stays
       null for the rest of the session after a sign-out and sign-in, and the
       home screen's permission bar, which renders nothing until it knows the
       answer, could not appear at all until the app was backgrounded (the
       foreground re-check) or restarted.

       Only writes what the OS reports, so it cannot retire the bar on its own:
       `notificationsBannerAsked` is false at this point, having just been
       purged. */
    dispatch(userActions.setNotificationsPermission(response));

    if (!response.granted) return;
    
    await syncPushToken("add");
  }
  const unregisterDevicePushToken = async () => await syncPushToken("remove");

  const handlePermissionResponse = useCallback(async (response: ExpoNotifications.PermissionResponse) => {
    const didGrantedValueChange = isGrantedRef.current !== response.granted;
    dispatch(userActions.setNotificationsPermission(response));
    
    if (!didGrantedValueChange) return;
    
    await syncPushToken(response.granted ? "add" : "remove");
  }, [syncPushToken, dispatch]);

  const checkPermissions = useCallback(async () => {
    const response = await ExpoNotifications.getPermissionsAsync();

    handlePermissionResponse(response);
  }, [handlePermissionResponse]);

  const enableNotifications = useCallback(async () => {
    if (!permission) {
      log("[enableNotifications]: No permission response");
      return;
    }

    if (!permission.canAskAgain) {
      openSettings();
      return;
    }

    const response = await ExpoNotifications.requestPermissionsAsync();

    handlePermissionResponse(response);
  }, [handlePermissionResponse]);

  return {
    permission,
    enableNotifications,
    registerDevicePushToken,
    unregisterDevicePushToken,
    checkPermissions,
    getExpoPushToken,
  };
}
