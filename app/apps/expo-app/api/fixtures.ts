import { log } from "@/logging";
import { supabase } from "@/supabase/client";
import { FixturesLeague, FixturesLeagueMember, FixturesMatch, FixturesMatchdays, FunctionsArgs } from "@/types/Fixtures";
import { didMatchStart } from "@/utils/didMatchStart";
import { InfiniteData, QueryKey, useInfiniteQuery, UseInfiniteQueryResult, useMutation, useQuery } from "@tanstack/react-query";
import { Tables } from "auth/supabase/database.types";
import { FixturesMatchState } from "auth/types";
import { queryClient } from "./client";
import { useUserProfileId } from "./profile";

type GetFixturesProps = {
  userId: string | null;
  roundNumber?: number;
  seasonId?: string;
}

type GetFixturesSubmissionProps = GetFixturesProps & Pick<FixturesMatch, "id">;

type GetFixturesMatchIndexProps = {
  match?: FixturesMatch;
  userId: string | null;
}

export const getFixtures = async ({ roundNumber, seasonId, userId }: GetFixturesProps) => {

  if (!userId) {
    throw new Error("No user id");
  };
  
  if (!roundNumber) {
    throw new Error("No round id");
  };

  if (!seasonId) {
    throw new Error("No season id");
  };

  const { data: matches } = await supabase
    .from("fixtures_matches")
    .select(`*`)
    .eq("round_number", roundNumber)
    .eq("season_id", seasonId)
    .order("starts_at,sportmonks_id", { ascending: true })
    .throwOnError();

  const matchIds = matches.map((match) => match.id);

  const { data: submissions } = await supabase
    .from("fixtures_submissions")
    .select("*")
    .in("match_id", matchIds)
    .eq("user_id", userId)
    .throwOnError();

  return matches.map((match) => {
    const submission = submissions.find((submission) => submission.match_id === match.id);

    return {
      ...match,
      points: submission?.points,
    };
  });
}

export const useFixturesMatches = (props: GetFixturesProps) => {
  const { roundNumber, seasonId, userId } = props;

  return useQuery({
    queryKey: ["fixtures_matches", roundNumber, seasonId, userId],
    queryFn: () => getFixtures(props),
    enabled: !!roundNumber && !!seasonId && !!userId,
  });
}

export const useFixturesMatchIndex = (props: GetFixturesMatchIndexProps) => {
  const { match, userId } = props;

  return useQuery({
    queryKey: ["fixtures_matches", match?.round_number, match?.season_id, userId],
    queryFn: () => getFixtures(props),
    enabled: !!match?.round_number && !!match?.season_id && !!userId,
    select: (matches) => {
      const index = Array.isArray(matches) ? matches?.findIndex((m) => m.id === match?.id) : 0;

      return index;
    }
  });
}

export const getFixturesSubmissions = async ({ roundNumber, seasonId, userId }: GetFixturesProps) => {

  if (!roundNumber) {
    throw new Error("No round id");
  };

  if (!userId) {
    throw new Error("No user id");
  };

  if (!seasonId) {
    throw new Error("No season id");
  };

  const { data: submissions } = await supabase
    .from("fixtures_submissions")
    .select(`
      *,
      match:fixtures_matches!inner (starts_at, state, round_number, season_id)
    `)
    .eq("user_id", userId)
    .eq("fixtures_matches.round_number", roundNumber)
    .eq("fixtures_matches.season_id", seasonId)
    .throwOnError();

  return submissions;
};

export const getFixturesSubmissionsQueryKey = ({ roundNumber, seasonId, userId }: GetFixturesProps) => {
  return ["fixtures_submissions", roundNumber, seasonId, userId] as QueryKey;
}

export const useFixturesSubmissions = (props: GetFixturesProps) => {
  const { roundNumber, seasonId, userId } = props;

  return useQuery({
    queryKey: getFixturesSubmissionsQueryKey(props),
    enabled: !!roundNumber && !!seasonId && !!userId,
    queryFn: () => getFixturesSubmissions(props),
  });
}

export const useFixturesSubmission = ({ id, ...props }: GetFixturesSubmissionProps) => {
  /* Destructed like this because we don't want to pass the match id as a query key */
  const { roundNumber, seasonId, userId } = props;

  return useQuery({
    queryKey: getFixturesSubmissionsQueryKey(props),
    enabled: !!roundNumber && !!seasonId && !!userId,
    queryFn: () => getFixturesSubmissions(props),
    select: (submissions) => {
      return submissions.find((submission) => submission.match_id === id);
    },
  });
}

export const useHasStartedFixturesMatch = ({ roundNumber, seasonId }: Pick<GetFixturesProps, "roundNumber" | "seasonId">) => {
  const userId = useUserProfileId();

  return useQuery({
    queryKey: ["fixtures_matches", roundNumber, seasonId, userId],
    queryFn: () => getFixtures({ roundNumber, seasonId, userId }),
    enabled: !!roundNumber && !!userId && !!seasonId,
    select: (matches) => {
      if (!Array.isArray(matches)) return false;

      return matches?.some((fixture) => fixture.state !== FixturesMatchState.NOT_STARTED);
    },
  });
}

export const useHasSubmissionsForAllMatches = ({ roundNumber, seasonId }: Pick<GetFixturesProps, "roundNumber" | "seasonId">) => {
  const userId = useUserProfileId();
  const { data: submissions } = useFixturesSubmissions({ roundNumber, seasonId, userId });
  const { data: matches } = useFixturesMatches({ roundNumber, seasonId, userId });

  if (!matches || !submissions) return { data: true };

  const numberOfMatches = matches?.length ?? 0;
  const numberOfSubmissions = submissions?.length ?? 0;

  return { data: numberOfMatches === numberOfSubmissions };
}

export const useFixturesMatchdays = ({ roundNumber, seasonId, userId }: GetFixturesProps) => {
  return useQuery({
    queryKey: ["fixtures_matches", roundNumber, seasonId, userId],
    queryFn: () => getFixtures({ roundNumber, seasonId, userId }),
    enabled: !!roundNumber && !!userId && !!seasonId,
    refetchInterval: 60 * 1000,
    select: (matches) => {
      const emptyValueMatchday: FixturesMatchdays = {};

      if (!Array.isArray(matches)) {
        return Object.entries(emptyValueMatchday);
      }

      const matchdays: FixturesMatchdays = matches.reduce((acc, fixture) => {
        const date = new Date(fixture.starts_at);
        const weekday = date.toDateString();

        return {
          ...acc,
          [weekday]: [...(acc?.[weekday] || []), fixture],
        };
      }, emptyValueMatchday);

      return Object.entries(matchdays);
    }
  });
}

const getFixturesRounds = async (season_id: string) => {
  const { data } = await supabase
    .from("fixtures_rounds")
    .select("*")
    .eq("published", true)
    .eq("season_id", season_id)
    .order("number", { ascending: false })
    .throwOnError();

  return data;
}

export const getPublicRoundMatches = async ({
  roundNumber,
  seasonId,
}: {
  roundNumber: number;
  seasonId: string;
}) => {
  const { data } = await supabase
    .from("fixtures_matches")
    .select("*")
    .eq("round_number", roundNumber)
    .eq("season_id", seasonId)
    .order("starts_at,sportmonks_id", { ascending: true })
    .throwOnError();

  return data;
};

export const useFixturesActiveSeasonRounds = () => {
  const { data: season_id } = useFixturesActiveSeasonId();

  return useQuery({
    enabled: !!season_id,
    queryKey: ["fixtures_rounds", season_id],
    queryFn: () => getFixturesRounds(season_id!),
  });
}

export const useFixturesRounds = (season_id?: string, activeOnly?: boolean) => {
  return useQuery({
    enabled: !!season_id,
    queryKey: ["fixtures_rounds", season_id],
    queryFn: () => getFixturesRounds(season_id!),
    select: (rounds) => {
      if (!activeOnly) return rounds;
      
      return rounds?.filter((round) => round.active);
    },
  });
}

export const useFixturesRoundsList = (season_id?: string) => {
  return useQuery({
    enabled: !!season_id,
    queryKey: ["fixtures_rounds", season_id],
    queryFn: () => getFixturesRounds(season_id!),
    select: (rounds) => rounds?.map((round) => ({
      title: `Runde ${round.number}`,
      value: round.number,
    })),
  });
}

const getFixturesSeasons = async () => {
  const { data: season } = await supabase
    .from("fixtures_seasons")
    .select("*")
    .eq("published", true)
    .order("ends_at", { ascending: false })
    .throwOnError();

  return season;
}

export const useFixturesSeasons = () => {
  return useQuery({
    queryKey: ["fixtures_seasons"],
    queryFn: () => getFixturesSeasons(),
  });
}

export const useFixturesSeasonsList = () => {
  return useQuery({
    queryKey: ["fixtures_seasons"],
    queryFn: () => getFixturesSeasons(),
    select: (season) => season?.map((season) => ({
      title: season.name,
      value: season.id,
      extra: season.active ? "I gang" : undefined,
    })),
  });
}

export const useFixturesSeason = (season_id?: string) => {
  return useQuery({
    queryKey: ["fixtures_season"],
    queryFn: () => getFixturesSeasons(),
    select: (seasons) => seasons?.find((season) => season.id === season_id),
  });
}

export const useFixturesActiveSeasonId = () => {
  return useQuery({
    queryKey: ["fixtures_seasons"],
    queryFn: () => getFixturesSeasons(),
    select: (season) => season?.find((season) => season.active)?.id,
  });
}

export const useFixturesLatestRound = () => {
  const { data: season_id } = useFixturesActiveSeasonId();

  return useQuery({
    queryKey: ["fixtures_rounds", season_id],
    enabled: !!season_id,
    queryFn: () => getFixturesRounds(season_id!),
    select: (rounds) => {
      return rounds[0];
    },
  });
}

export const usePublicNextRound = () => {
  const { data: seasonId, isLoading: seasonLoading } = useFixturesActiveSeasonId();
  const { data: round, isLoading: roundLoading } = useFixturesLatestRound();

  const roundNumber = round?.number;

  const matchesQuery = useQuery({
    queryKey: ["fixtures_public_matches", roundNumber, seasonId],
    enabled: !!roundNumber && !!seasonId,
    queryFn: () => getPublicRoundMatches({ roundNumber: roundNumber!, seasonId: seasonId! }),
  });

  const isLoading =
    seasonLoading ||
    (!!seasonId && roundLoading) ||
    (!!roundNumber && !!seasonId && matchesQuery.isLoading);

  return {
    round,
    matches: matchesQuery.data ?? [],
    isLoading,
  };
};

export const useFixturesLatestRoundId = () => {
  const { data: season_id } = useFixturesActiveSeasonId();
  const { data: id } = useQuery({
    queryKey: ["fixtures_rounds", season_id],
    enabled: !!season_id,
    queryFn: () => getFixturesRounds(season_id!),
    select: (rounds) => {
      return rounds[0].id;
    },
  });

  return id;
}

export const useUpdateFixturesSubmissions = () => { 
  const userProfileId = useUserProfileId();

  return useMutation({
    mutationFn: async (submissions: Awaited<ReturnType<typeof getFixturesSubmissions>>) => {
      if (!Array.isArray(submissions)) {
        throw new Error("`submissions` is not an array");
      }

      const remainingMatches = submissions.filter((submission) => !didMatchStart(submission.match) && submission !== undefined);
      const upsertMatches = remainingMatches.map(({ match: _match, points: _points, ...submission }) => submission);

      return await supabase.from("fixtures_submissions")
        .upsert(upsertMatches,
          {
            onConflict: "user_id,match_id",
            ignoreDuplicates: false
          }
        )
        .throwOnError();
    },
    onSettled: (_data, error, variables) => {
      if (error) {
        log(error)
      }

      if (!Array.isArray(variables)) return;

      const { match } = variables.find(({ match }) => match.round_number) ?? {};

      if (!match) return;

      queryClient.invalidateQueries({ queryKey: getFixturesSubmissionsQueryKey({ roundNumber: match.round_number, seasonId: match.season_id, userId: userProfileId }) })
    },
  });
}

const numberOfLeaderboardItems = 100;

export type UseFixturesLeaderboardResult = UseInfiniteQueryResult<InfiniteData<FixturesLeagueMember[]>, Error>;

const getFixturesLeaderboardNextPageParam = (lastPage: FixturesLeagueMember[], allPages: FixturesLeagueMember[][]) => {
  if (!lastPage) return undefined;
  return allPages.length + 1;
}

type GetFixturesLeaderboardProps = {
  pageParam?: number;
} & FixturesLeaderboardProps;

export const getFixturesLeaderboard = async ({ pageParam = 1, roundNumber, seasonId }: GetFixturesLeaderboardProps) => {
  if (!roundNumber || !seasonId) return [];

  const from = (pageParam - 1) * numberOfLeaderboardItems;
  const to = pageParam * numberOfLeaderboardItems - 1;

  const { data } = await supabase
    .from("fixtures_stats")
    .select(`
      rank: overall_rank,
      points: total_points,
      user_id,
      profile:user_id (*)
    `)
    .eq("season_id", seasonId)
    .eq("round_number", roundNumber)
    .order("overall_rank", { ascending: true })
    .range(from, to)
    .throwOnError();

  return data;
}

type FixturesLeaderboardProps = {
  seasonId?: string;
  roundNumber?: number;
}

export const useFixturesOverallLeaderboard = ({ seasonId, roundNumber }: FixturesLeaderboardProps): UseFixturesLeaderboardResult => {
  return useInfiniteQuery({
    enabled: !!seasonId && !!roundNumber,
    queryKey: ["fixtures_stats_overall", seasonId, roundNumber],
    getNextPageParam: getFixturesLeaderboardNextPageParam,
    queryFn: ({ pageParam }) => getFixturesLeaderboard({ pageParam, seasonId, roundNumber }),
    initialPageParam: 1,
  });
}

export const useFixturesRoundLeaderboard = ({ seasonId, roundNumber }: FixturesLeaderboardProps): UseFixturesLeaderboardResult => {
  return useInfiniteQuery({
    enabled: !!seasonId && !!roundNumber,
    queryKey: ["fixtures_stats_round", seasonId, roundNumber],
    getNextPageParam: getFixturesLeaderboardNextPageParam,
    queryFn: async ({ pageParam }) => {
      if (!seasonId || !roundNumber) return [];

      const from = (pageParam - 1) * numberOfLeaderboardItems;
      const to = pageParam * numberOfLeaderboardItems - 1;

      const { data } = await supabase
        .from("fixtures_stats")
        .select(`
          rank,
          points,
          user_id,
          profile:user_id (*)
        `)
        .eq("round_number", roundNumber)
        .eq("season_id", seasonId)
        .order("rank", { ascending: true })
        .range(from, to)
        .throwOnError();

      return data;
    },
    initialPageParam: 1,
  });
}

interface GetFixturesLeagueProps {
  seasonId: string;
  roundNumber: number;
}

interface GetFixturesLeagueRoundProps extends GetFixturesLeagueProps {
  leagueId: string;
}

export const getFixturesLeagues = async ({ seasonId, roundNumber }: GetFixturesLeagueProps) => {
  const { data } = await supabase
    .rpc('get_leagues_with_members', {
      _season_id: seasonId,
      _round_number: roundNumber
    })
    .throwOnError();

  return data as FixturesLeague[];
}

export const useFixturesLeagues = ({ seasonId, roundNumber }: Partial<GetFixturesLeagueProps>) => {
  const userProfileId = useUserProfileId();

  return useQuery({
    enabled: !!userProfileId && !!seasonId && !!roundNumber,
    queryKey: ["fixtures_leagues", userProfileId, seasonId, roundNumber],
    queryFn: () => {
      if (!seasonId || !roundNumber) return undefined;

      return getFixturesLeagues({ seasonId, roundNumber });
    },
  });
}

export const useFixturesLeagueRound = ({ leagueId, seasonId, roundNumber }: Partial<GetFixturesLeagueRoundProps>) => {
  return useQuery({
    enabled: !!leagueId && !!seasonId && !!roundNumber,
    queryKey: ["fixtures_league_round", leagueId, seasonId, roundNumber],
    queryFn: async () => {
      if (!leagueId || !seasonId || !roundNumber) return undefined;

      const { data } = await supabase
        .rpc('get_league_round', {
          _league_id: leagueId,
          _season_id: seasonId,
          _round_number: roundNumber
        })
        .single()
        .throwOnError();

      return data as FixturesLeague;
    },
  });
}

export const useFixturesLeagueSearch = (search: string) => {
  return useQuery({
    queryKey: ["fixtures_leagues_search", search],
    queryFn: async () => {
      if (search.length < 3) return [];

      const { data } = await supabase
        .from("fixtures_leagues")
        .select("id, name")
        .ilike("name", `%${search}%`)
        .throwOnError();

      return data;
    },
  });
}

export const useCreateFixturesLeague = () => {
  return useMutation({
    mutationFn: async (args: Pick<Tables<"fixtures_leagues">, "name" | "password">) => {
      const { data } = await supabase
        .from("fixtures_leagues")
        .insert(args)
        .throwOnError();

      return data;
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ['fixtures_leagues'] })
    },
  });
}

export const useJoinFixturesLeague = () => {
  return useMutation({
    mutationFn: async (args: FunctionsArgs<"join_league">) => {
      await supabase
        .rpc("join_league", args)
        .throwOnError();
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ['fixtures_leagues'] })
    },
  });
}

export const useLeaveFixturesLeague = () => {
  return useMutation({
    mutationFn: async (_league_id: string) => {
      await supabase
        .rpc("leave_league", { _league_id })
        .throwOnError();
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ['fixtures_leagues'] })
    },
  });
}


// delete_league / remove_league_member are newer than the checked-in
// database.types.ts. Run `pnpm types` after applying
// 20260818120000_league_admin_controls.sql and these casts can go away.
type UntypedRpc = {
  rpc: (fn: string, args: Record<string, unknown>) => { throwOnError: () => Promise<unknown> };
};

/** Host-only. The server re-checks; hiding the button is not the guard. */
export const useDeleteFixturesLeague = () => {
  return useMutation({
    mutationFn: async (_league_id: string) => {
      await (supabase as unknown as UntypedRpc).rpc("delete_league", { _league_id }).throwOnError();
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ["fixtures_leagues"] });
    },
  });
};

/** Host-only. Removing yourself is rejected server-side — leave or delete instead. */
export const useRemoveFixturesLeagueMember = () => {
  return useMutation({
    mutationFn: async ({ leagueId, userId }: { leagueId: string; userId: string }) => {
      await (supabase as unknown as UntypedRpc).rpc("remove_league_member", { _league_id: leagueId, _user_id: userId }).throwOnError();
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ["fixtures_leagues"] });
    },
  });
};

export const useFixturesStats = ({ userId, seasonId }: Omit<GetFixturesProps, "roundNumber">) => {
  return useQuery({
    enabled: !!userId && !!seasonId,
    queryKey: ["fixtures_stats", userId, seasonId],
    refetchInterval: 60 * 1000,
    queryFn: async () => {
      const { data } = await supabase
        .from("fixtures_stats")
        .select()
        .eq("user_id", userId!)
        .eq("season_id", seasonId!)
        .order("round_number", { ascending: false })
        .throwOnError();

      return data;
    },
  });
}

export const useFixturesLifetimeStats = (userId: string | null) => {
  return useQuery({
    enabled: !!userId,
    queryKey: ["fixtures_lifetime_stats", userId],
    queryFn: async () => {
      const { data } = await supabase
        .from("fixtures_lifetime_stats")
        .select()
        .eq("user_id", userId!)
        .single()
        .throwOnError();

       return data; 
    },
  });
}

export const useFixturesRoundRankings = (userId: string | null, seasonId?: string) => {
  return useQuery({
    enabled: !!userId && !!seasonId,
    queryKey: ["fixtures_round_rankings", userId, seasonId],
    queryFn: async () => {
      const { data } = await supabase
        .from("fixtures_stats")
        .select()
        .eq("user_id", userId!)
        .eq("season_id", seasonId!)
        .order("round_number", { ascending: true })
        .throwOnError();

      return data;
    },
  });
}

export const useFixturesRoundPrizes = () => {
  const { data: season_id } = useFixturesActiveSeasonId();

  return useQuery({
    enabled: !!season_id,
    queryKey: ["fixtures_round_rankings", season_id],
    queryFn: async () => {
      const { data } = await supabase
        .from("fixtures_prizes")
        .select()
        .eq("season_id", season_id!)
        .order("round_number", { ascending: true })
        .throwOnError();

      return data;
    },
  });
}

export interface FixturesMainPrize {
  id: string;
  rank: number;
  name: string;
  price: string | null;
  image: string | null;
  link: string | null;
}

// Top-3 season prizes shown on the Fixtures "Præmier" tab. Admin-editable via
// the `fixtures_main_prizes` table (public read); the screen falls back to a
// hardcoded podium when the table is empty. Cast to any until `pnpm types`
// regenerates the Database types with this table.
export const useFixturesMainPrizes = () => {
  return useQuery({
    queryKey: ["fixtures_main_prizes"],
    queryFn: async (): Promise<FixturesMainPrize[]> => {
      const { data } = await (supabase as any)
        .from("fixtures_main_prizes")
        .select("id, rank, name, price, image, link")
        .order("rank", { ascending: true })
        .throwOnError();

      return (data ?? []) as FixturesMainPrize[];
    },
  });
};

export enum Location {
  HOME = "home",
  AWAY = "away"
}
