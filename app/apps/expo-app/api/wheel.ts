import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/supabase/client";
import { useUserProfile } from "@/api/profile";

/**
 * Prize wheel ("Lykkehjul"). Segments are admin-managed and read here to
 * render the wheel; the spin itself goes through the server-authoritative
 * `spin_wheel` RPC (weighted pick + members-only + once-per-week gate live
 * in the DB function, not the client).
 */
export interface WheelSegment {
  id: string;
  label: string;
  is_win: boolean;
  color: string | null;
  weight: number;
  sort_order: number;
}

export interface SpinResult {
  segment_id: string;
  label: string;
  is_win: boolean;
}

export interface LastSpin {
  label: string;
  is_win: boolean;
  created_at: string;
}

/** Monday 00:00 of the current week, in the viewer's local time. */
const startOfWeek = (): Date => {
  const now = new Date();
  const day = now.getDay(); // 0 = Sun … 6 = Sat
  const diff = (day + 6) % 7; // days since Monday
  const monday = new Date(now);
  monday.setDate(now.getDate() - diff);
  monday.setHours(0, 0, 0, 0);
  return monday;
};

export const getWheelSegments = async (): Promise<WheelSegment[]> => {
  try {
    const { data, error } = await supabase
      .from("wheel_segments")
      .select("id, label, is_win, color, weight, sort_order")
      .eq("active", true)
      .gt("weight", 0)
      .order("sort_order", { ascending: true })
      .order("created_at", { ascending: true });

    if (error || !data) return [];
    return data as WheelSegment[];
  } catch {
    return [];
  }
};

export const useWheelSegments = () =>
  useQuery({
    queryKey: ["wheel_segments"],
    queryFn: getWheelSegments,
    staleTime: 5 * 60 * 1000,
  });

/** The member's most recent spin, and whether it happened this week. */
export const useWheelStatus = () => {
  const { data: profile } = useUserProfile();
  const userId = profile?.id;

  return useQuery({
    queryKey: ["wheel_status", userId],
    enabled: !!userId,
    queryFn: async (): Promise<{ hasSpunThisWeek: boolean; lastSpin: LastSpin | null }> => {
      try {
        const { data, error } = await supabase
          .from("wheel_spins")
          .select("label:segment_label, is_win, created_at")
          .eq("user_id", userId!)
          .order("created_at", { ascending: false })
          .limit(1);

        if (error || !data || data.length === 0) return { hasSpunThisWeek: false, lastSpin: null };

        const last = data[0] as LastSpin;
        const hasSpunThisWeek = new Date(last.created_at) >= startOfWeek();
        return { hasSpunThisWeek, lastSpin: last };
      } catch {
        return { hasSpunThisWeek: false, lastSpin: null };
      }
    },
  });
};

export const useSpinWheel = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (): Promise<SpinResult> => {
      const { data, error } = await supabase.rpc("spin_wheel");
      if (error) throw new Error(error.message);
      const row = Array.isArray(data) ? data[0] : data;
      if (!row) throw new Error("No result");
      return row as SpinResult;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["wheel_status"] });
    },
  });
};
