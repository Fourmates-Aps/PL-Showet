import { supabase } from "@/supabase/client";
import { Collection, Episode, TimelineContentResponse } from "@/types/Content";
import { useIsMember } from "@/utils/useUserProfile";
import { useQuery } from "@tanstack/react-query";

type PublicContentType = "Audio" | "Video";

// Public/anon reads select an explicit column list that OMITS the premium
// `signed_playback_id` / `video_signed_playback_id`. Those are the keys to the
// full premium streams; non-members never need them (the public players only use
// the public `playback_id` for the 30s preview), so we don't ship them to anon
// clients. The public `playback_id` is still returned so the preview can play —
// the 30s cap for premium remains a client-side UX gate. NOTE: this is
// defense-in-depth, not full enforcement: the `content` table's RLS is
// `USING (true)`, so a hand-crafted anon query could still request the signed
// columns, and the public preview stream is the full episode capped in the
// player. Truly masking the preview server-side needs a separate 30s Mux preview
// asset per premium episode (a preview_playback_id) — deferred by decision.
const PUBLIC_CONTENT_COLUMNS = [
  "blurhash",
  "collection",
  "content_type",
  "created_at",
  "description",
  "duration",
  "episode",
  "featured",
  "hidden",
  "id",
  "image",
  "orientation",
  "playback_id",
  "premium",
  "published",
  "season",
  "tag",
  "title",
  "type",
  "video_playback_id",
  "video_premium",
].join(", ");

/**
 * Anon-safe read of published content for the public marketing pages. The
 * `content` table is readable by all users (RLS `USING (true)`); this only
 * returns published, non-hidden rows and excludes the premium signed playback
 * ids (see {@link PUBLIC_CONTENT_COLUMNS}).
 */
export const getPublicContent = async ({
  contentType,
  limit,
}: {
  contentType?: PublicContentType;
  limit?: number;
}): Promise<Episode[]> => {
  let query = supabase
    .from("content")
    .select(PUBLIC_CONTENT_COLUMNS)
    .eq("published", true)
    .eq("hidden", false)
    .order("created_at", { ascending: false });

  if (contentType) query = query.eq("content_type", contentType);
  if (limit) query = query.limit(limit);

  const { data } = await query.throwOnError();

  return data as unknown as Episode[];
};

export const usePublicPodcasts = () =>
  useQuery({
    queryKey: ["public_content", "Audio"],
    queryFn: () => getPublicContent({ contentType: "Audio" }),
  });

/**
 * All published episodes — audio AND video — newest first. The Oplev-podcasts page
 * needs both (it has a "Kun video" filter and plays video episodes); querying by a
 * single content_type would hide the other format, e.g. a video episode that is the
 * newest release.
 */
export const usePublicEpisodes = () =>
  useQuery({
    queryKey: ["public_content", "episodes"],
    queryFn: () => getPublicContent({}),
  });

export const usePublicVideos = () =>
  useQuery({
    queryKey: ["public_content", "Video"],
    queryFn: () => getPublicContent({ contentType: "Video" }),
  });

export const usePublicLatestContent = (limit = 12) =>
  useQuery({
    queryKey: ["public_content", "latest", limit],
    queryFn: () => getPublicContent({ limit }),
  });

export const getAllContent = async () => {
  const { data: content } = await supabase
    .from("content")
    .select("*")
    .neq("type", "Highlight")
    .eq("published", true)
    .eq("hidden", false)
    .order("created_at", { ascending: false })
    .throwOnError();

  // const { data: highlights } = shouldDisplayHighlights ? await supabase
  //   .from("content")
  //   .select("*")
  //   .eq("type", "Highlight")
  //   .eq("published", true)
  //   .eq("hidden", false)
  //   .order("created_at", { ascending: false })
  //   .throwOnError()
  // : { data: [] };

  const { data: collections } = await supabase
    .from("collections")
    .select("*")
    .throwOnError();

  const { data: promotions } = await supabase
    .from("promotions")
    .select("*")
    .throwOnError();

  return {
    data: {
      content,
      // highlights,
      collections,
      promotions
    }
  };
};
export const getCollection = async (id: string) => {
  const { data } = await supabase
    .from("collections")
    .select("*")
    .eq("id", id)
    .single()
    .throwOnError();

  return data;
}

export const getEpisodesByCollection = async (collection: string, season: number) => {
  const { data } = await supabase
    .from("content")
    .select("*")
    .eq("collection", collection)
    .eq("type", "Episode")
    .eq("season", season)
    .order("episode", { ascending: true })
    .throwOnError();

  return data;
};

export const useContent = () => {
  const isMember = useIsMember();

  return useQuery({
    queryKey: ["content"],
    queryFn: getAllContent,
    staleTime: 1000 * 60 * 60 /* 1 hour */,
    select: ({ data: rawData }) => {
      if (!rawData) return [];

      const { content, collections, promotions } = rawData;

      const timelineContent = content.reduce((acc, item) => {
        const { type, collection } = item;

        if (type === "Episode" && collection) {
          const index = acc.findIndex((item) => "data" in item && item.data.id === collection);

          if (index >= 0 && "episodes" in acc[index]) {
            acc[index].episodes.push(item);
            return acc;
          }

          const data = collections.find(({ id }) => id === collection);
          const episodes = [item];

          if (!data) return acc;

          const newItem: Collection = { data, episodes };

          acc.push(newItem);
          return acc;
        }

        acc.push(item);

        return acc;
      }, [] as TimelineContentResponse);

      // const timelineHighlights: Collection | undefined =
      //   highlights && highlights.length > 0
      //     ? {
      //         data: {
      //           created_at: highlights[0]?.created_at ?? new Date().toISOString(),
      //           featured: false,
      //           id: "highlights",
      //           message: null,
      //           description: null,
      //           image: null,
      //           name: "Højdepunkter",
      //           blurhash: null,
      //         },
      //         episodes: highlights ?? [],
      //       }
      //     : undefined;

      if (!isMember) {
        if (promotions.length > 0 && content.length >= 2) {
          timelineContent.splice(2, 0, promotions[0]);
        }

        if (promotions.length > 1 && timelineContent.length >= 7) {
          timelineContent.splice(7, 0, promotions[1]);
        }
      }

      // const data = timelineHighlights ? [...timelineContent, timelineHighlights] : timelineContent;

      return timelineContent;
    },
  });
};

export const useCollection = (id?: string | null) => {
  return useQuery({
    queryKey: ["collection", id],
    queryFn: () => getCollection(id!),
    enabled: !!id,
  });
};

export const useEpisodesByCollection = (collection?: string, season?: number) => {
  return useQuery({
    queryKey: ["episodes", collection, season],
    queryFn: () => getEpisodesByCollection(collection!, season!),
    enabled: !!collection && !!season,
  });
};
