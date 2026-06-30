import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { cronGuard } from "../_shared/guard.ts";
import { supabaseAdmin } from "../_shared/supabaseAdmin.ts";
import { ExpoPushMessage } from "../_types/notifications.ts";
import { getRecipients } from "../_utils/getRecipients.ts";
import { res } from "../_utils/res.ts";
import { sendNotifications } from "../_utils/sendNotifications.ts";
import { sendCustomNotificationParamsSchema } from "../_utils/validateRequestBody.ts";

Deno.serve(async (req) => {
  try { 
    cronGuard(req);

    if (req.method !== "POST") {
      return res.error(new Error("Method Not Allowed"), 405);
    }

    const params = await req.json();

    const { club, type, title, body, data } = sendCustomNotificationParamsSchema.parse(params);

    const { data: rows } = await supabaseAdmin
      .rpc("get_user_ids_for_custom_notification", { club, type })
      .throwOnError();

    const recipients = getRecipients(rows);
  
    const messages = recipients.map((recipient): ExpoPushMessage => ({
      to: recipient.token,
      data,
      title,
      body,
      channelId: "default",
    }));

    return await sendNotifications(type, messages);
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unknown error";
    console.error("Error sending notifications:", error);
    return res.error(new Error(message));
  }
});
