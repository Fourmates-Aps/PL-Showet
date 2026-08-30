import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/supabase/client";

/**
 * Weekly prize draw ("Lykkehjul"). Admins schedule a prize with a draw_time;
 * every active member is auto-entered; a pg_cron job cryptographically picks the
 * winner at draw_time. The app only reads — the wheel is a visual-only reveal of
 * an already-decided result.
 */
export type PrizeStatus = "scheduled" | "drawing" | "completed" | "cancelled";

export interface Prize {
  id: string;
  title: string;
  description: string;
  image: string | null;
  draw_time: string;
  status: PrizeStatus;
}

export interface DrawResult {
  prize_id: string;
  winner_user_id: string | null;
  winner_name: string | null;
  /** The winner's favourite-club code (public profile field), for the crest on
   *  the reveal card. Null when they support no club or it can't be read. */
  winner_fan_of: string | null;
  executed_at: string;
}

export interface HistoryEntry {
  prize_id: string;
  winner_user_id: string | null;
  winner_name: string | null;
  executed_at: string;
  title: string;
  image: string | null;
}

export interface CurrentDraw {
  prize: Prize | null;
  result: DrawResult | null;
}

/** Every scheduled (not-yet-drawn) prize, soonest first — for the "upcoming
 *  draws" list. Includes the one useCurrentDraw features; the screen filters
 *  that out so the list shows only the ones beyond the featured draw. */
export const useUpcomingDraws = () =>
  useQuery({
    queryKey: ["draws", "upcoming"],
    staleTime: 30_000,
    queryFn: async (): Promise<Prize[]> => {
      try {
        const { data, error } = await supabase
          .from("prizes")
          .select("id, title, description, image, draw_time, status")
          .eq("status", "scheduled")
          .order("draw_time", { ascending: true });
        if (error || !data) return [];
        return data as Prize[];
      } catch {
        return [];
      }
    },
  });

/** The single draw the app should focus on: an in-progress one, else the next
 *  upcoming one, else the most recent completed one (for the reveal). */
export const useCurrentDraw = () =>
  useQuery({
    queryKey: ["draws", "current"],
    // Poll so State 1 → State 2/3 transitions happen without a manual refresh.
    refetchInterval: (query) => {
      const data = query.state.data as CurrentDraw | undefined;
      const p = data?.prize;
      if (!p) return 60_000;
      if (p.status === "drawing") return 4_000;
      if (p.status === "scheduled") {
        const ms = new Date(p.draw_time).getTime() - Date.now();
        return ms < 2 * 60_000 ? 5_000 : 30_000; // tighten as the draw approaches
      }
      return 60_000;
    },
    queryFn: async (): Promise<CurrentDraw> => {
      try {
        const { data: prizes, error } = await supabase
          .from("prizes")
          .select("id, title, description, image, draw_time, status")
          .in("status", ["scheduled", "drawing", "completed"])
          .order("draw_time", { ascending: true });

        if (error || !prizes) return { prize: null, result: null };

        const drawing = prizes.find((p) => p.status === "drawing");
        const nextScheduled = prizes.filter((p) => p.status === "scheduled")[0];
        const latestCompleted = prizes.filter((p) => p.status === "completed").sort((a, b) => b.draw_time.localeCompare(a.draw_time))[0];
        const prize = (drawing ?? nextScheduled ?? latestCompleted ?? null) as Prize | null;

        let result: DrawResult | null = null;
        if (prize && (prize.status === "drawing" || prize.status === "completed")) {
          const { data } = await supabase
            .from("draw_results_public")
            .select("prize_id, winner_user_id, winner_name, executed_at")
            .eq("prize_id", prize.id)
            .maybeSingle();
          result = data ? ({ ...(data as DrawResult), winner_fan_of: null }) : null;

          // The winner's club isn't in the PII-free view; read the public
          // fan_of field from their profile so the reveal card can show a crest.
          if (result?.winner_user_id) {
            const { data: prof } = await supabase
              .from("profiles")
              .select("fan_of")
              .eq("id", result.winner_user_id)
              .maybeSingle();
            result = { ...result, winner_fan_of: (prof?.fan_of as string | null) ?? null };
          }
        }
        return { prize, result };
      } catch {
        return { prize: null, result: null };
      }
    },
  });

/** Eligible participant count (all active members are auto-entered). */
export const useParticipantCount = () =>
  useQuery({
    queryKey: ["draws", "participant_count"],
    staleTime: 60_000,
    queryFn: async (): Promise<number> => {
      try {
        const { data, error } = await supabase.rpc("active_member_count");
        if (error || typeof data !== "number") return 0;
        return data;
      } catch {
        return 0;
      }
    },
  });

/** Past winners — the public Hall of Fame. */
export const useDrawHistory = () =>
  useQuery({
    queryKey: ["draws", "history"],
    staleTime: 5 * 60_000,
    queryFn: async (): Promise<HistoryEntry[]> => {
      try {
        const { data, error } = await supabase
          .from("draw_results_public")
          .select("prize_id, winner_user_id, winner_name, executed_at, prize_title, prize_image")
          .not("winner_user_id", "is", null)
          .order("executed_at", { ascending: false })
          .limit(50);

        if (error || !data) return [];
        return data.map((row: any) => ({
          prize_id: row.prize_id,
          winner_user_id: row.winner_user_id,
          winner_name: row.winner_name,
          executed_at: row.executed_at,
          title: row.prize_title ?? "Præmie",
          image: row.prize_image ?? null,
        }));
      } catch {
        return [];
      }
    },
  });
