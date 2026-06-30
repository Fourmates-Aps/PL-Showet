import { ExpoPushMessage } from "../_types/notifications.ts";

export const prepareJsonPayload = (messages: ExpoPushMessage[]) => {
  return messages.map(({ data, ...message }) => ({ ...message, data: data ? JSON.stringify(data) : undefined }));
}