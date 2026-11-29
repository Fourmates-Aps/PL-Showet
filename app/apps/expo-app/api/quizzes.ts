import { useMutation, useQuery } from "@tanstack/react-query";
import { supabase } from "@/supabase/client";
import { queryClient } from "./client";
import { useUserProfileId } from "./profile";

/**
 * Quiz gamification (Phase 4 — app read/play layer).
 *
 * The server is the single source of truth: answers are written only through
 * the `submit_answer` RPC (row-locks the quiz, re-validates the deadline), the
 * correct options are never sent pre-reveal (clients read `quiz_options_public`,
 * which omits `is_correct`), and results come from `get_quiz_result`, which
 * refuses until the quiz is graded. Points land via admin/cron grading — the
 * app only reads `quiz_stats` / `quiz_overall_stats`.
 *
 * The quiz tables are not yet in the generated Database types (the migration is
 * applied manually, out of band with codegen), so this file casts the client
 * once and hand-types every return shape below.
 * ponytail: regenerate `database.types.ts` and drop `sb`.
 */
const sb = supabase as any;

export type QuizStatus = "published" | "graded";

export interface QuizOption {
  id: string;
  label: string;
  order_index: number;
}

export interface QuizQuestion {
  id: string;
  prompt: string;
  order_index: number;
  time_limit_seconds: number;
  options: QuizOption[];
}

export interface QuizStartResult {
  deadline: string;
  remaining_seconds: number;
  expired: boolean;
}

export interface QuizLockResult {
  correct_option_id: string | null;
  points_awarded: number;
  current_total_score: number;
  is_correct: boolean;
}

export interface QuizProgressRow {
  question_id: string;
  order_index: number;
  locked: boolean;
  your_option_id: string | null;
  is_correct: boolean | null;
  correct_option_id: string | null;
  points: number | null;
  started_at: string | null;
  deadline: string | null;
}

export interface QuizListItem {
  id: string;
  title: string;
  description: string | null;
  image: string | null;
  status: QuizStatus;
  starts_at: string;
  deadline: string;
  graded_at: string | null;
  questionCount: number;
  answeredCount: number;
}

export interface QuizDetail {
  id: string;
  title: string;
  description: string | null;
  image: string | null;
  status: QuizStatus;
  starts_at: string;
  deadline: string;
  graded_at: string | null;
  questions: QuizQuestion[];
  /** question_id → the option_id this user chose (own submissions only). */
  answers: Record<string, string>;
}

export interface QuizResultRow {
  question_id: string;
  prompt: string;
  correct_option_id: string | null;
  your_option_id: string | null;
  your_points: number;
}

export interface QuizStanding {
  total_points: number;
  quizzes_played: number;
  correct_total: number;
  rank: number | null;
}

export interface LeaderboardRow {
  user_id: string;
  total_points: number;
  quizzes_played: number;
  correct_total: number;
  public_name: string | null;
  avatar_url: string | null;
  fan_of: string | null;
  is_member: boolean | null;
  is_legacy_member: boolean | null;
}

/** Published + graded quizzes, newest deadline first, with the viewer's own
 *  answered-count so the list can show "3/5 besvaret". */
export const useQuizzes = () => {
  const uid = useUserProfileId();
  return useQuery({
    queryKey: ["quiz", "list", uid],
    staleTime: 30_000,
    // Poll so a grade (open→graded, points earned) lands without a manual reload.
    refetchInterval: 15_000,
    queryFn: async (): Promise<QuizListItem[]> => {
      const { data: quizzes, error } = await sb
        .from("quizzes")
        .select("id, title, description, image, status, starts_at, deadline, graded_at")
        .in("status", ["published", "graded"])
        .order("deadline", { ascending: false });
      if (error || !quizzes?.length) return [];

      const ids = quizzes.map((q: any) => q.id);
      const { data: questions } = await sb.from("quiz_questions").select("id, quiz_id").in("quiz_id", ids);
      const questionCount: Record<string, number> = {};
      (questions ?? []).forEach((r: any) => (questionCount[r.quiz_id] = (questionCount[r.quiz_id] ?? 0) + 1));

      // RLS limits quiz_submissions to the viewer's own rows, so a bare select is their answers.
      const { data: subs } = await sb.from("quiz_submissions").select("quiz_id").in("quiz_id", ids);
      const answeredCount: Record<string, number> = {};
      (subs ?? []).forEach((r: any) => (answeredCount[r.quiz_id] = (answeredCount[r.quiz_id] ?? 0) + 1));

      return quizzes.map((q: any) => ({
        ...q,
        questionCount: questionCount[q.id] ?? 0,
        answeredCount: answeredCount[q.id] ?? 0,
      }));
    },
  });
};

/** One quiz with its questions, public options (no correct flag) and the
 *  viewer's own answers — the play screen's data. */
export const useQuiz = (id?: string) =>
  useQuery({
    queryKey: ["quiz", "detail", id],
    enabled: !!id,
    staleTime: 15_000,
    queryFn: async (): Promise<QuizDetail | null> => {
      const { data: quiz } = await sb
        .from("quizzes")
        .select("id, title, description, image, status, starts_at, deadline, graded_at")
        .eq("id", id)
        .maybeSingle();
      if (!quiz) return null;

      const { data: questions } = await sb
        .from("quiz_questions")
        .select("id, prompt, order_index, time_limit_seconds")
        .eq("quiz_id", id)
        .order("order_index", { ascending: true });

      const qIds = (questions ?? []).map((q: any) => q.id);
      const optionsByQuestion: Record<string, QuizOption[]> = {};
      if (qIds.length) {
        const { data: opts } = await sb
          .from("quiz_options_public")
          .select("id, question_id, label, order_index")
          .in("question_id", qIds)
          .order("order_index", { ascending: true });
        (opts ?? []).forEach((o: any) => {
          (optionsByQuestion[o.question_id] ??= []).push({ id: o.id, label: o.label, order_index: o.order_index });
        });
      }

      const { data: subs } = await sb.from("quiz_submissions").select("question_id, option_id").eq("quiz_id", id);
      const answers: Record<string, string> = {};
      (subs ?? []).forEach((s: any) => (answers[s.question_id] = s.option_id));

      return {
        ...quiz,
        questions: (questions ?? []).map((q: any) => ({ ...q, options: optionsByQuestion[q.id] ?? [] })),
        answers,
      };
    },
  });

/** The viewer's per-question progress: which are locked, their pick + revealed
 *  correctness, and the server deadline of the in-progress one. Drives resume. */
export const useQuizProgress = (quizId?: string, enabled = true) =>
  useQuery({
    queryKey: ["quiz", "progress", quizId],
    enabled: !!quizId && enabled,
    staleTime: 0,
    queryFn: async (): Promise<QuizProgressRow[]> => {
      const { data, error } = await sb.rpc("quiz_my_progress", { _quiz_id: quizId });
      if (error) throw error;
      return (data ?? []) as QuizProgressRow[];
    },
  });

/** Start a question: the server stamps start + deadline and returns the seconds
 *  left (authoritative; the client counts down from this, not its own clock). */
export const useStartQuestion = (quizId: string) =>
  useMutation({
    mutationFn: async (questionId: string): Promise<QuizStartResult> => {
      const { data, error } = await sb.rpc("quiz_start_question", { _question_id: questionId });
      if (error) throw error;
      return data as QuizStartResult;
    },
    onSettled: () => queryClient.invalidateQueries({ queryKey: ["quiz", "progress", quizId] }),
  });

/** Submit the held pick (or null on timeout) → lock + score + reveal, atomically.
 *  Idempotent server-side, so the timeout-fire and a manual tap can't double-score. */
export const useSubmitAndLock = (quizId: string) =>
  useMutation({
    mutationFn: async ({ questionId, optionId }: { questionId: string; optionId: string | null }): Promise<QuizLockResult> => {
      const { data, error } = await sb.rpc("quiz_submit_and_lock", { _question_id: questionId, _option_id: optionId });
      if (error) throw error;
      return data as QuizLockResult;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["quiz", "progress", quizId] });
      queryClient.invalidateQueries({ queryKey: ["quiz", "leaderboard"] });
      queryClient.invalidateQueries({ queryKey: ["quiz", "standing"] });
      queryClient.invalidateQueries({ queryKey: ["quiz", "list"] });
    },
  });

/** Overall quiz leaderboard — top scorers with their public profile. */
export const useQuizLeaderboard = (limit = 50) =>
  useQuery({
    queryKey: ["quiz", "leaderboard", limit],
    staleTime: 60_000,
    refetchInterval: 15_000,
    queryFn: async (): Promise<LeaderboardRow[]> => {
      const { data: stats } = await sb
        .from("quiz_overall_stats")
        .select("user_id, total_points, quizzes_played, correct_total")
        .order("total_points", { ascending: false })
        .order("user_id", { ascending: true })
        .limit(limit);
      if (!stats?.length) return [];

      const ids = stats.map((s: any) => s.user_id);
      const { data: profiles } = await sb
        .from("profiles")
        .select("id, public_name, avatar_url, fan_of, is_member, is_legacy_member")
        .in("id", ids);
      const byId: Record<string, any> = {};
      (profiles ?? []).forEach((p: any) => (byId[p.id] = p));

      return stats.map((s: any) => ({
        user_id: s.user_id,
        total_points: s.total_points,
        quizzes_played: s.quizzes_played,
        correct_total: s.correct_total,
        public_name: byId[s.user_id]?.public_name ?? null,
        avatar_url: byId[s.user_id]?.avatar_url ?? null,
        fan_of: byId[s.user_id]?.fan_of ?? null,
        is_member: byId[s.user_id]?.is_member ?? null,
        is_legacy_member: byId[s.user_id]?.is_legacy_member ?? null,
      }));
    },
  });

/** The viewer's own standing: totals + rank (one count of everyone above them). */
export const useQuizStanding = (userId?: string | null) =>
  useQuery({
    queryKey: ["quiz", "standing", userId],
    enabled: !!userId,
    staleTime: 60_000,
    refetchInterval: 15_000,
    queryFn: async (): Promise<QuizStanding> => {
      const { data: row } = await sb
        .from("quiz_overall_stats")
        .select("total_points, quizzes_played, correct_total")
        .eq("user_id", userId)
        .maybeSingle();
      if (!row) return { total_points: 0, quizzes_played: 0, correct_total: 0, rank: null };

      const { count } = await sb
        .from("quiz_overall_stats")
        .select("user_id", { count: "exact", head: true })
        .gt("total_points", row.total_points);
      return { ...row, rank: (count ?? 0) + 1 };
    },
  });
