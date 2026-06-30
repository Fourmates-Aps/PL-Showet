import { Expo } from "npm:expo-server-sdk@4.0.0";
import { ExpoPushMessage, ExpoPushTicket } from "../_types/notifications.ts";
import { res } from "./res.ts";
import { supabaseAdmin } from "../_shared/supabaseAdmin.ts";
import { Tables } from "../_types/database.types.ts";
import { prepareJsonPayload } from "./prepareJsonPayload.ts";

export type NotificationType = keyof Omit<Tables<"notifications">, "user_id">;

export const expo = new Expo();

export async function sendNotifications(type: NotificationType, messages: ExpoPushMessage[]) {
  let status = {
    message: "No notifications to send",
    sent: 0,
    errors: 0,
    total: 0
  };

  if (messages.length > 0) {
    const chunks = expo.chunkPushNotifications(messages);

    const tickets: ExpoPushTicket[] = [];

    for (const chunk of chunks) {
      try {
        const ticketChunk = await expo.sendPushNotificationsAsync(chunk);
        tickets.push(...ticketChunk);
        // NOTE: If a ticket contains an error code in ticket.details.error, you
        // must handle it appropriately. The error codes are listed in the Expo
        // documentation:
        // https://docs.expo.io/push-notifications/sending-notifications/#individual-errors
      } catch (error) {
        console.error(error);
      }
    }

    const successfulTickets = tickets.filter((t) => t.status === "ok");
    const errorTickets = tickets.filter((t) => t.status === "error");

    status = {
      message: "Notifications sent successfully",
      sent: successfulTickets.length,
      errors: errorTickets.length,
      total: tickets.length
    };
  }

  if (status.sent > 0 || status.errors > 0) {
    const payload = prepareJsonPayload(messages);

    await supabaseAdmin.from("notifications_logs").insert({
      payload,
      sent: status.sent,
      errors: status.errors,
      type,
    });
  }

  return res.success(JSON.stringify(status));
}

