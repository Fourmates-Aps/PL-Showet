import { Expo } from "npm:expo-server-sdk@4.0.0";
import { ExpoPushMessage, ExpoPushReceipt, ExpoPushTicket } from "../_types/notifications.ts";
import { res } from "./res.ts";
import { supabaseAdmin } from "../_shared/supabaseAdmin.ts";
import { Tables } from "../_types/database.types.ts";
import { prepareJsonPayload } from "./prepareJsonPayload.ts";
import { Category, CATEGORY_OF, decideSend } from "./notificationGate.ts";

export type NotificationType = keyof Omit<Tables<"notifications">, "user_id">;

export const expo = new Expo();

/** Read the per-category kill-switches. Returns null when unreadable so the gate
 *  fails closed for the 4 toggle categories (ungated types still send). */
async function readNotificationSettings(): Promise<Record<Category, boolean> | null> {
  try {
    // notification_settings is a new table, not in the generated edge types yet.
    const { data, error } = await supabaseAdmin
      .from("notification_settings" as never)
      .select("category, enabled");
    if (error || !data || data.length === 0) return null;
    const map = {} as Record<string, boolean>;
    for (const row of data as unknown as { category: string; enabled: boolean }[]) {
      map[row.category] = row.enabled;
    }
    return map as Record<Category, boolean>;
  } catch (e) {
    console.error("[sendNotifications] settings read failed; failing closed:", e);
    return null;
  }
}

/** How long to wait before fetching receipts. Expo returns the delivery errors
 *  we care about (InvalidCredentials, DeviceNotRegistered, MessageTooBig) within
 *  a few seconds; this stays inside the edge function's runtime budget.
 *  ponytail: single in-invocation wait. A receipt that isn't ready yet is simply
 *  skipped — add a deferred receipt-polling pass only if slow receipts ever matter. */
const RECEIPT_DELAY_MS = 4000;

export async function sendNotifications(type: NotificationType, messages: ExpoPushMessage[]) {
  if (messages.length === 0) {
    return res.success(JSON.stringify({ message: "No notifications to send", sent: 0, errors: 0, total: 0 }));
  }

  // Admin kill-switch: read immediately before dispatch. A disabled category (or
  // an unreadable settings row, fail-closed) suppresses the whole broadcast.
  const settings = await readNotificationSettings();
  const decision = decideSend(type, settings);
  if (!decision.send) {
    await supabaseAdmin.from("notifications_logs").insert({
      // No member PII / message bodies in a suppressed log — marker only.
      payload: { status: "suppressed", reason: decision.reason, category: CATEGORY_OF[type] ?? null },
      sent: 0,
      errors: 0,
      type,
    });
    console.warn(`[sendNotifications] suppressed "${type}" (${decision.reason})`);
    return res.success(JSON.stringify({ message: "suppressed", reason: decision.reason, sent: 0, errors: 0, total: 0 }));
  }

  const chunks = expo.chunkPushNotifications(messages);
  const tickets: ExpoPushTicket[] = [];
  // Receipt ids come back later keyed on their own id, so remember which token
  // each ok-ticket's receipt belongs to — that is how a DeviceNotRegistered
  // receipt is traced back to the token to prune.
  const receiptIdToToken = new Map<string, string>();

  for (const chunk of chunks) {
    try {
      const ticketChunk = await expo.sendPushNotificationsAsync(chunk);

      ticketChunk.forEach((ticket, i) => {
        tickets.push(ticket);
        if (ticket.status === "ok" && ticket.id) {
          receiptIdToToken.set(ticket.id, chunk[i].to as string);
        }
      });
    } catch (error) {
      console.error("[sendNotifications] send chunk failed:", error);
    }
  }

  const ticketErrors = tickets.filter((t) => t.status === "error");

  // A ticket with status "ok" only means Expo accepted the message, NOT that
  // APNs/FCM delivered it. The real delivery result — and credential failures
  // like InvalidCredentials (wrong-team APNs key) that are otherwise invisible —
  // lives in the receipts.
  const receiptIds = [...receiptIdToToken.keys()];
  const receiptErrors: { token: string; error?: string; message?: string }[] = [];
  const tokensToPrune = new Set<string>();

  if (receiptIds.length > 0) {
    await new Promise((resolve) => setTimeout(resolve, RECEIPT_DELAY_MS));

    for (const idChunk of expo.chunkPushNotificationReceiptIds(receiptIds)) {
      try {
        const receipts = await expo.getPushNotificationReceiptsAsync(idChunk);

        for (const [receiptId, receipt] of Object.entries(receipts) as [string, ExpoPushReceipt][]) {
          if (receipt.status !== "error") continue;

          const token = receiptIdToToken.get(receiptId) ?? receiptId;
          const error = receipt.details?.error;
          receiptErrors.push({ token, error, message: receipt.message });

          // DeviceNotRegistered = the install was deleted or notifications
          // revoked; the token is dead forever, so drop it to stop re-sending.
          if (error === "DeviceNotRegistered" && receiptIdToToken.has(receiptId)) {
            tokensToPrune.add(receiptIdToToken.get(receiptId)!);
          }
        }
      } catch (error) {
        console.error("[sendNotifications] getReceipts failed:", error);
      }
    }
  }

  if (tokensToPrune.size > 0) {
    await pruneTokens([...tokensToPrune]);
  }

  const status = {
    message: "Notifications processed",
    sent: tickets.length - ticketErrors.length,
    errors: ticketErrors.length + receiptErrors.length,
    ticketErrors: ticketErrors.length,
    receiptErrors: receiptErrors.length,
    pruned: tokensToPrune.size,
    total: tickets.length,
  };

  // Surface the real failures in the function logs so an iOS-wide outage (every
  // receipt erroring) is visible instead of hidden behind "sent: N".
  if (receiptErrors.length > 0) {
    console.error(`[sendNotifications] ${receiptErrors.length} receipt error(s):`, receiptErrors.slice(0, 20));
  }

  if (status.total > 0) {
    await supabaseAdmin.from("notifications_logs").insert({
      payload: prepareJsonPayload(messages),
      // errors now counts real delivery failures (ticket + receipt), not just
      // the ones Expo rejected up front.
      sent: status.sent,
      errors: status.errors,
      type,
    });
  }

  return res.success(JSON.stringify(status));
}

/** Remove dead push tokens from every notifications row that holds them. */
const pruneTokens = async (tokens: string[]) => {
  for (const token of tokens) {
    const { data: rows, error } = await supabaseAdmin
      .from("notifications")
      .select("user_id, expo_push_tokens")
      .contains("expo_push_tokens", [token]);

    if (error || !rows) {
      console.error("[sendNotifications] prune lookup failed:", error);
      continue;
    }

    for (const row of rows) {
      const next = (row.expo_push_tokens ?? []).filter((t: string) => t !== token);
      await supabaseAdmin.from("notifications").update({ expo_push_tokens: next }).eq("user_id", row.user_id);
    }
  }
};
