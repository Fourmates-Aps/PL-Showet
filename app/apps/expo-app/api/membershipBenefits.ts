import { supabase } from "@/supabase/client";
import { useQuery } from "@tanstack/react-query";

export interface MembershipBenefit {
  image: string;
  text: string;
  fit?: "cover" | "contain";
  scale?: number;
}

// Admin-editable membership benefits ("Bliv medlem og få eksklusive fordele"),
// shown on the front page, Bliv medlem (priser) and Om PL Showet. Public read;
// the screens fall back to a hardcoded list when the table is empty. Cast to any
// until `pnpm types` regenerates the Database types with this table.
export const useMembershipBenefits = () => {
  return useQuery({
    queryKey: ["membership_benefits"],
    queryFn: async () => {
      const { data } = await (supabase as any)
        .from("membership_benefits")
        .select("position, text, image, fit, scale")
        .order("position", { ascending: true })
        .throwOnError();

      const rows = (data ?? []) as { text: string | null; image: string | null; fit: string | null; scale: number | null }[];
      return rows.map((r) => ({
        image: r.image ?? "",
        text: r.text ?? "",
        fit: r.fit === "contain" ? "contain" : "cover",
        scale: r.scale ?? undefined,
      })) as MembershipBenefit[];
    },
  });
};
