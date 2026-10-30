import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { adminGuard } from '@/lib/adminAuth';
import { closeQuizEarly, gradeQuiz, publishQuiz, regradeQuiz } from '@/lib/quizzes';

const msg = (e: unknown) => (e instanceof Error ? e.message : 'Internal server error');
const schema = z.object({ action: z.enum(['publish', 'close', 'grade', 'regrade']) });

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const denied = await adminGuard();
  if (denied) return denied;
  try {
    const { id } = await params;
    const { action } = schema.parse(await req.json());
    if (action === 'publish') await publishQuiz(id);
    else if (action === 'close') await closeQuizEarly(id);
    else if (action === 'grade') await gradeQuiz(id);
    else await regradeQuiz(id);
    return NextResponse.json({ success: true });
  } catch (e) {
    console.error('API Error (quiz action):', e);
    return NextResponse.json({ error: msg(e) }, { status: 400 });
  }
}
