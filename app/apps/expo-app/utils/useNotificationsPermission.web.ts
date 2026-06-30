import { UpdateExpoPushTokensProps, useUpdateExpoPushTokens } from "@/api/notifications";
import { log } from "@/logging";
import * as ExpoNotifications from "expo-notifications";
import { useCallback, useRef } from "react";
import { openSettings } from "./openSettings";
import { useDispatch, useSelector } from "@/redux";
import { userActions, userSelectors } from "@/redux/user.slice";

export function useNotificationsPermission() {

  const permission = null;
  const enableNotifications = () => {};
  const registerDevicePushToken = () => {};
  const unregisterDevicePushToken = () => {};
  const checkPermissions = () => {};
  const getExpoPushToken = () => {};

  return {
    permission,
    enableNotifications,
    registerDevicePushToken,
    unregisterDevicePushToken,
    checkPermissions,
    getExpoPushToken,
  };
}
