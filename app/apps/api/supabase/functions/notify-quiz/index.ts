// Push every (opted-in) member when a new quiz goes live. Called by the admin
// publish action; cron-guarded like the other notify functions.
import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { cronGuard } from "../_shared/guard.ts";
import { supabaseAdmin } from "../_shared/supabaseAdmin.ts";
import { ExpoPushMessage } from "../_types/notifications.ts";
import { getRecipients } from "../_utils/getRecipients.ts";
import { res } from "../_utils/res.ts";
import { sendNotifications } from "../_utils/sendNotifications.ts";

Deno.serve(async (req) => {
  try {
    cronGuard(req);

    if (req.method !== "POST") {
      return res.error(new Error("Method Not Allowed"), 405);
    }

    // { quiz_id?, title?, test_email? } — title is filled from the quiz when
    // omitted. test_email (sent only by a dev admin) restricts the push to that
    // one account instead of every member.
    let quizId: string | undefined;
    let title: string | undefined;
    let testEmail: string | undefined;
    try {
      const body = await req.json();
      quizId = body?.quiz_id ?? undefined;
      title = body?.title ?? undefined;
      testEmail = body?.test_email ?? undefined;
    } catch {
      /* no body */
    }

    if (!title && quizId) {
      const { data } = await supabaseAdmin.from("quizzes").select("title").eq("id", quizId).maybeSingle();
      title = (data as { title?: string } | null)?.title ?? undefined;
    }

    const copy = {
      title: "Ny quiz 🧠",
      body: title
        ? `“${title}” er klar! Spil med og kom på ranglisten.`
        : "En ny quiz er klar! Spil med og kom på ranglisten.",
      url: quizId ? `/quiz/${quizId}` : "/quiz",
    };

    // Dev: send to one test account only. Prod: every opted-in member.
    const { data: rows } = testEmail
      ? await supabaseAdmin.rpc("get_push_tokens_for_email" as never, { _email: testEmail } as never).throwOnError()
      : await supabaseAdmin.rpc("get_user_ids_for_quiz" as never).throwOnError();

    const recipients = getRecipients((rows ?? []) as never);
    if (testEmail) {
      console.log(`notify-quiz: TEST MODE → ${testEmail} (${recipients.length} token(s))`);
    }

    const messages = recipients.map((recipient): ExpoPushMessage => ({
      to: recipient.token,
      data: {
        url: copy.url,
      },
      channelId: "default",
      title: copy.title,
      body: copy.body,
    }));

    // "quiz" is a new notifications column; cast past the stale edge types
    // (the value is only logged as text in notifications_logs).
    return await sendNotifications("quiz" as never, messages);
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unknown error";
    console.error("Error sending quiz notifications:", error);
    return res.error(new Error(message));
  }
});
