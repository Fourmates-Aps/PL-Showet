import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/supabase/client";

/**
 * Member discount codes ("rabatkoder") shown on the in-app Rabatkoder page.
 * Admins manage them from the dashboard; the app reads the active ones.
 * A missing table (e.g. on an environment where the migration hasn't run)
 * resolves to an empty list so the page just renders no deals.
 */
export interface DiscountCode {
  id: string;
  name: string;
  headline: string;
  code: string | null;
  image: string | null;
  image_mode: "cover" | "contain";
  href: string | null;
  sort_order: number;
  active: boolean;
}

export const getDiscountCodes = async (): Promise<DiscountCode[]> => {
  try {
    const { data, error } = await supabase
      .from("discount_codes")
      .select("id, name, headline, code, image, image_mode, href, sort_order, active")
      .eq("active", true)
      .order("sort_order", { ascending: true });

    if (error || !data) return [];

    return data.map((row) => ({
      id: row.id,
      name: row.name,
      headline: row.headline,
      code: row.code,
      image: row.image,
      image_mode: row.image_mode === "contain" ? "contain" : "cover",
      href: row.href,
      sort_order: row.sort_order,
      active: row.active,
    }));
  } catch {
    return [];
  }
};

export const useDiscountCodes = () =>
  useQuery({
    queryKey: ["discount_codes"],
    queryFn: getDiscountCodes,
    staleTime: 5 * 60 * 1000,
  });
