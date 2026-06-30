import { Expo } from "npm:expo-server-sdk@4.0.0";
import { Tables } from "../_types/database.types.ts";
import { NotificationRecipient } from "../_types/notifications.ts";

export const isExpoPushToken = Expo.isExpoPushToken.bind(Expo);

export const getRecipients = (recipients: Pick<Tables<"notifications">, "expo_push_tokens" | "user_id">[]) => {
  return recipients.reduce((arr, { expo_push_tokens, user_id }) => {
    if (!Array.isArray(expo_push_tokens) || expo_push_tokens.length === 0) {
      return arr;
    }

    const items = expo_push_tokens.reduce((arr, token) => {
      if (!isExpoPushToken(token)) {
        console.warn(`Invalid Expo push token: ${token}`);
        return arr;
      }

      return [...arr, { token, user_id }];
    }, [] as NotificationRecipient[]);
    
    return [...arr, ...items];
  }, [] as NotificationRecipient[]);
}