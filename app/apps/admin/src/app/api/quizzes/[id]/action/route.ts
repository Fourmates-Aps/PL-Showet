import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { adminGuard } from '@/lib/adminAuth';
import { closeQuizEarly, publishQuiz } from '@/lib/quizzes';

const msg = (e: unknown) => (e instanceof Error ? e.message : 'Internal server error');
// Batch grading is retired — scoring is live/per-question now.
/* `notify` is opt-in, not opt-out. Publishing used to push to every member
   automatically, which is exactly what the client asked to be able to avoid.
   Omitted means no push, so any caller not updated for this publishes quietly
   rather than surprising ~every member with a notification. */
const schema = z.object({ action: z.enum(['publish', 'close']), notify: z.boolean().optional() });

// Push every opted-in member that a new quiz is live. Best-effort: never fails
// the publish. Mirrors the player-vote open notification.
async function notifyNewQuiz(id: string) {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY;
  const cronSecret = process.env.CRON_SECRET;
  if (!url || !serviceKey || !cronSecret) {
    console.warn('notifyNewQuiz skipped — missing env (NEXT_PUBLIC_SUPABASE_URL / service key / CRON_SECRET)');
    return;
  }
  // In dev (local `next dev`) only push to the developer's own account, not every
  // member. In a production build NODE_ENV === 'production' → notify all members.
  // Override with QUIZ_NOTIFY_TEST_EMAIL if needed.
  const testEmail =
    process.env.QUIZ_NOTIFY_TEST_EMAIL ||
    (process.env.NODE_ENV !== 'production' ? 'noumanmughal0123@gmail.com' : undefined);
  try {
    await fetch(`${url}/functions/v1/notify-quiz`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${serviceKey}`,
        'x-cron-secret': cronSecret,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({ quiz_id: id, ...(testEmail ? { test_email: testEmail } : {}) })
    });
  } catch (e) {
    console.error('new-quiz notification failed', e);
  }
}

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const denied = await adminGuard();
  if (denied) return denied;
  try {
    const { id } = await params;
    const { action, notify } = schema.parse(await req.json());
    if (action === 'publish') {
      await publishQuiz(id);
      if (notify) await notifyNewQuiz(id);
    } else await closeQuizEarly(id);
    return NextResponse.json({ success: true });
  } catch (e) {
    console.error('API Error (quiz action):', e);
    return NextResponse.json({ error: msg(e) }, { status: 400 });
  }
}
