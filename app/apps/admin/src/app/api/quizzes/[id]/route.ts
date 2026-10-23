import { NextResponse } from 'next/server';
import { adminGuard } from '@/lib/adminAuth';
import { deleteQuiz, getQuizForEdit } from '@/lib/quizzes';

const msg = (e: unknown) => (e instanceof Error ? e.message : 'Internal server error');

export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const denied = await adminGuard();
  if (denied) return denied;
  try {
    const { id } = await params;
    const quiz = await getQuizForEdit(id);
    if (!quiz) return NextResponse.json({ error: 'Not found' }, { status: 404 });
    return NextResponse.json({ success: true, data: quiz });
  } catch (e) {
    console.error('API Error (quiz GET):', e);
    return NextResponse.json({ error: msg(e) }, { status: 500 });
  }
}

export async function DELETE(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const denied = await adminGuard();
  if (denied) return denied;
  try {
    const { id } = await params;
    await deleteQuiz(id);
    return NextResponse.json({ success: true });
  } catch (e) {
    console.error('API Error (quiz DELETE):', e);
    return NextResponse.json({ error: msg(e) }, { status: 400 });
  }
}
