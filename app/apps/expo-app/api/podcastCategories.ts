import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/supabase/client";

/**
 * Admin-managed podcast categories — these ARE the `collections` rows. Each
 * category maps to episodes via content.collection = collection.id. Returns the
 * categories ordered by sort_order (then name). Errors resolve to an empty list
 * so the browse tiles simply render nothing rather than crashing.
 *
 * Cast to `any` for the `sort_order` column until `pnpm types` is run after the
 * migration that adds it.
 */
export interface PodcastCategory {
  id: string;
  name: string;
  image: string | null;
  sortOrder: number;
}

export const getPodcastCategories = async (): Promise<PodcastCategory[]> => {
  try {
    const { data, error } = await (supabase as any)
      .from("collections")
      .select("id, name, image, sort_order")
      .order("sort_order", { ascending: true })
      .order("name", { ascending: true });
    if (error || !data) return [];

    return (data as { id: string; name: string | null; image: string | null; sort_order: number | null }[])
      .filter((r) => r.id && r.name)
      .map((r) => ({ id: r.id, name: r.name as string, image: r.image ?? null, sortOrder: r.sort_order ?? 0 }));
  } catch {
    return [];
  }
};

export const usePodcastCategories = () =>
  useQuery({
    queryKey: ["podcast_categories"],
    queryFn: getPodcastCategories,
    staleTime: 5 * 60 * 1000,
  });
