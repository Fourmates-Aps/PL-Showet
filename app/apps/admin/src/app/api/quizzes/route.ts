import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { adminGuard } from '@/lib/adminAuth';
import { listQuizzes, saveQuizDraft } from '@/lib/quizzes';

const msg = (e: unknown) => (e instanceof Error ? e.message : 'Internal server error');

export async function GET() {
  const denied = await adminGuard();
  if (denied) return denied;
  try {
    return NextResponse.json({ success: true, data: await listQuizzes() });
  } catch (e) {
    console.error('API Error (quizzes GET):', e);
    return NextResponse.json({ error: msg(e) }, { status: 500 });
  }
}

const optionSchema = z.object({
  id: z.string().optional(),
  label: z.string().min(1),
  order_index: z.number().int(),
  is_correct: z.boolean()
});
const questionSchema = z.object({
  id: z.string().optional(),
  prompt: z.string().min(1),
  order_index: z.number().int(),
  time_limit_seconds: z.number().int().min(10, 'Timer skal være 10–120 sek.').max(120, 'Timer skal være 10–120 sek.'),
  options: z.array(optionSchema)
});
const saveSchema = z.object({
  id: z.string().nullable(),
  title: z.string().min(1, 'Titel er påkrævet'),
  description: z.string().nullable().optional(),
  image: z.string().min(1, 'Billede er påkrævet'),
  starts_at: z.string(),
  deadline: z.string(),
  questions: z.array(questionSchema)
});

export async function POST(req: NextRequest) {
  const denied = await adminGuard();
  if (denied) return denied;
  try {
    const body = saveSchema.parse(await req.json());
    const id = await saveQuizDraft({
      id: body.id,
      title: body.title,
      description: body.description ?? null,
      image: body.image ?? null,
      starts_at: body.starts_at,
      deadline: body.deadline,
      questions: body.questions
    });
    return NextResponse.json({ success: true, data: { id } });
  } catch (e) {
    console.error('API Error (quizzes POST):', e);
    return NextResponse.json({ error: msg(e) }, { status: 400 });
  }
}
