import { NotificationData } from "../_types/notifications.ts";

export const getDataValue = (property: string, data: NotificationData) => {
  const value = data[property];

  if (!value || typeof value !== "string") {
    throw new Error(`[newRound]: Invalid \`${property}\` in data`);
  }

  return value;
}