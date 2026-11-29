import 'server-only';
import { createClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseServiceKey = process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!supabaseUrl || !supabaseServiceKey) throw new Error('Missing Supabase environment variables');

const sb = createClient(supabaseUrl, supabaseServiceKey);

export type QuizStatus = 'draft' | 'published' | 'graded';

export interface QuizListItem {
  id: string;
  title: string;
  image: string | null;
  status: QuizStatus;
  starts_at: string;
  deadline: string;
  graded_at: string | null;
  questionCount: number;
  participantCount: number;
}

export interface QuizOptionEdit {
  id?: string;
  label: string;
  order_index: number;
  is_correct: boolean;
}
export interface QuizQuestionEdit {
  id?: string;
  prompt: string;
  order_index: number;
  time_limit_seconds: number;
  options: QuizOptionEdit[];
}
export interface QuizEdit {
  id: string;
  title: string;
  description: string | null;
  image: string | null;
  status: QuizStatus;
  starts_at: string;
  deadline: string;
  questions: QuizQuestionEdit[];
}

// ── Reads ─────────────────────────────────────────────────
export async function listQuizzes(): Promise<QuizListItem[]> {
  const { data: quizzes, error } = await sb
    .from('quizzes')
    .select('id, title, image, status, starts_at, deadline, graded_at')
    .order('created_at', { ascending: false });
  if (error) throw new Error(error.message);

  // Counts per quiz (admin volume is small → a couple of grouped fetches).
  const { data: questions } = await sb.from('quiz_questions').select('quiz_id');
  const { data: subs } = await sb.from('quiz_submissions').select('quiz_id, user_id');

  const qCount = new Map<string, number>();
  (questions ?? []).forEach((q) => qCount.set(q.quiz_id as string, (qCount.get(q.quiz_id as string) ?? 0) + 1));
  const pSet = new Map<string, Set<string>>();
  (subs ?? []).forEach((s) => {
    const set = pSet.get(s.quiz_id as string) ?? new Set<string>();
    set.add(s.user_id as string);
    pSet.set(s.quiz_id as string, set);
  });

  return (quizzes ?? []).map((q) => ({
    id: q.id as string,
    title: q.title as string,
    image: (q.image as string) ?? null,
    status: q.status as QuizStatus,
    starts_at: q.starts_at as string,
    deadline: q.deadline as string,
    graded_at: (q.graded_at as string) ?? null,
    questionCount: qCount.get(q.id as string) ?? 0,
    participantCount: pSet.get(q.id as string)?.size ?? 0
  }));
}

export async function getQuizForEdit(id: string): Promise<QuizEdit | null> {
  const { data: quiz, error } = await sb
    .from('quizzes')
    .select('id, title, description, image, status, starts_at, deadline')
    .eq('id', id)
    .maybeSingle();
  if (error) throw new Error(error.message);
  if (!quiz) return null;

  const { data: questions } = await sb
    .from('quiz_questions')
    .select('id, prompt, order_index, time_limit_seconds')
    .eq('quiz_id', id)
    .order('order_index');
  const qids = (questions ?? []).map((q) => q.id as string);
  const { data: options } = qids.length
    ? await sb.from('quiz_options').select('id, question_id, label, order_index, is_correct').in('question_id', qids).order('order_index')
    : { data: [] as any[] };

  return {
    id: quiz.id as string,
    title: quiz.title as string,
    description: (quiz.description as string) ?? null,
    image: (quiz.image as string) ?? null,
    status: quiz.status as QuizStatus,
    starts_at: quiz.starts_at as string,
    deadline: quiz.deadline as string,
    questions: (questions ?? []).map((q) => ({
      id: q.id as string,
      prompt: q.prompt as string,
      order_index: q.order_index as number,
      time_limit_seconds: (q.time_limit_seconds as number) ?? 30,
      options: (options ?? [])
        .filter((o) => o.question_id === q.id)
        .map((o) => ({
          id: o.id as string,
          label: o.label as string,
          order_index: o.order_index as number,
          is_correct: !!o.is_correct
        }))
    }))
  };
}

export interface QuizQuestionStat {
  prompt: string;
  order_index: number;
  reached: number; // players who started this question
  answered: number; // locked with a pick
  correct: number;
  wrong: number;
  noAnswer: number; // locked, ran out of time with no pick
  correctPct: number; // correct / answered
}
export interface QuizResults {
  title: string;
  status: QuizStatus;
  questionCount: number;
  participants: number; // answered at least one question
  completed: number; // locked every question
  leaderboard: { user_id: string; name: string | null; points: number; correct_count: number; total_questions: number }[];
  questionStats: QuizQuestionStat[];
}

export async function getQuizResults(id: string): Promise<QuizResults | null> {
  const { data: quiz } = await sb.from('quizzes').select('title, status').eq('id', id).maybeSingle();
  if (!quiz) return null;

  const { data: stats } = await sb
    .from('quiz_stats')
    .select('user_id, points, correct_count, total_questions')
    .eq('quiz_id', id)
    .order('points', { ascending: false })
    .limit(100);
  const userIds = (stats ?? []).map((s) => s.user_id as string);
  const { data: profiles } = userIds.length
    ? await sb.from('profiles').select('id, public_name').in('id', userIds)
    : { data: [] as any[] };
  const name = new Map((profiles ?? []).map((p) => [p.id as string, (p.public_name as string) ?? null]));

  const { data: questions } = await sb.from('quiz_questions').select('id, prompt, order_index').eq('quiz_id', id).order('order_index');
  const { data: subs } = await sb
    .from('quiz_submissions')
    .select('question_id, user_id, option_id, is_correct, locked_at')
    .eq('quiz_id', id);
  const qCount = (questions ?? []).length;

  // Per-player locked count → participants + completed.
  const lockedByUser = new Map<string, number>();
  (subs ?? []).forEach((s) => {
    if (s.locked_at) lockedByUser.set(s.user_id as string, (lockedByUser.get(s.user_id as string) ?? 0) + 1);
  });
  const participants = lockedByUser.size;
  const completed = qCount > 0 ? Array.from(lockedByUser.values()).filter((n) => n >= qCount).length : 0;

  const questionStats: QuizQuestionStat[] = (questions ?? []).map((q) => {
    const rows = (subs ?? []).filter((s) => s.question_id === q.id);
    const locked = rows.filter((s) => s.locked_at);
    const answered = locked.filter((s) => s.option_id);
    const correct = locked.filter((s) => s.is_correct).length;
    return {
      prompt: q.prompt as string,
      order_index: q.order_index as number,
      reached: rows.length,
      answered: answered.length,
      correct,
      wrong: answered.length - correct,
      noAnswer: locked.length - answered.length,
      correctPct: answered.length ? Math.round((correct / answered.length) * 100) : 0
    };
  });

  return {
    title: quiz.title as string,
    status: quiz.status as QuizStatus,
    questionCount: qCount,
    participants,
    completed,
    leaderboard: (stats ?? []).map((s) => ({
      user_id: s.user_id as string,
      name: name.get(s.user_id as string) ?? null,
      points: s.points as number,
      correct_count: s.correct_count as number,
      total_questions: s.total_questions as number
    })),
    questionStats
  };
}

// ── Mutations (all via SECURITY DEFINER, service-only RPCs) ─────────────────
export async function saveQuizDraft(input: {
  id: string | null;
  title: string;
  description: string | null;
  image: string | null;
  starts_at: string;
  deadline: string;
  questions: QuizQuestionEdit[];
}): Promise<string> {
  const { data, error } = await sb.rpc('save_quiz_draft', {
    _quiz_id: input.id,
    _title: input.title,
    _description: input.description,
    _image: input.image,
    _starts_at: input.starts_at,
    _deadline: input.deadline,
    _questions: input.questions
  });
  if (error) throw new Error(error.message);
  return data as string;
}

const callRpc = async (fn: string, quizId: string, extra: Record<string, unknown> = {}) => {
  const { error } = await sb.rpc(fn, { _quiz_id: quizId, ...extra });
  if (error) throw new Error(error.message);
};

export const publishQuiz = (id: string) => callRpc('publish_quiz', id);
export const closeQuizEarly = (id: string) => callRpc('close_quiz_early', id);
export const deleteQuiz = (id: string) => callRpc('delete_quiz', id);
