import { log } from "@/logging";
import { supabase } from "@/supabase/client";
import {
  FixturesLeague,
  FixturesLeagueMember,
  FixturesMatch,
  FixturesMatchdays,
  FixturesRoundPlayer,
  FunctionsArgs,
  PlayerVoteStat,
  PlayerVoteWinner,
} from "@/types/Fixtures";
import { isGuessReadyToSave } from "@/utils/didMatchStart";
import { pickPlayerVoteRound, type ActiveVoteRound } from "@/utils/pickPlayerVoteRound";
import { InfiniteData, QueryKey, useInfiniteQuery, UseInfiniteQueryResult, useMutation, useQuery } from "@tanstack/react-query";
import { Tables } from "auth/supabase/database.types";
import { FixturesMatchState } from "auth/types";
import { queryClient } from "./client";
import { useUserProfileId } from "./profile";

type GetFixturesProps = {
  userId: string | null;
  roundNumber?: number;
  seasonId?: string;
};

type GetFixturesSubmissionProps = GetFixturesProps & Pick<FixturesMatch, "id">;

type GetFixturesMatchIndexProps = {
  match?: FixturesMatch;
  userId: string | null;
};

export const getFixtures = async ({ roundNumber, seasonId, userId }: GetFixturesProps) => {
  if (!userId) {
    throw new Error("No user id");
  }

  if (!roundNumber) {
    throw new Error("No round id");
  }

  if (!seasonId) {
    throw new Error("No season id");
  }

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
};

export const useFixturesMatches = (props: GetFixturesProps) => {
  const { roundNumber, seasonId, userId } = props;

  return useQuery({
    queryKey: ["fixtures_matches", roundNumber, seasonId, userId],
    queryFn: () => getFixtures(props),
    enabled: !!roundNumber && !!seasonId && !!userId,
  });
};

export const useFixturesMatchIndex = (props: GetFixturesMatchIndexProps) => {
  const { match, userId } = props;

  return useQuery({
    queryKey: ["fixtures_matches", match?.round_number, match?.season_id, userId],
    queryFn: () => getFixtures(props),
    enabled: !!match?.round_number && !!match?.season_id && !!userId,
    select: (matches) => {
      const index = Array.isArray(matches) ? matches?.findIndex((m) => m.id === match?.id) : 0;

      return index;
    },
  });
};

export const getFixturesSubmissions = async ({ roundNumber, seasonId, userId }: GetFixturesProps) => {
  if (!roundNumber) {
    throw new Error("No round id");
  }

  if (!userId) {
    throw new Error("No user id");
  }

  if (!seasonId) {
    throw new Error("No season id");
  }

  const { data: submissions } = await supabase
    .from("fixtures_submissions")
    .select(
      `
      *,
      match:fixtures_matches!inner (starts_at, state, round_number, season_id)
    `,
    )
    .eq("user_id", userId)
    .eq("fixtures_matches.round_number", roundNumber)
    .eq("fixtures_matches.season_id", seasonId)
    .throwOnError();

  return submissions;
};

export const getFixturesSubmissionsQueryKey = ({ roundNumber, seasonId, userId }: GetFixturesProps) => {
  return ["fixtures_submissions", roundNumber, seasonId, userId] as QueryKey;
};

export const useFixturesSubmissions = (props: GetFixturesProps) => {
  const { roundNumber, seasonId, userId } = props;

  return useQuery({
    queryKey: getFixturesSubmissionsQueryKey(props),
    enabled: !!roundNumber && !!seasonId && !!userId,
    queryFn: () => getFixturesSubmissions(props),
  });
};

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
};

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
};

export const useHasSubmissionsForAllMatches = ({ roundNumber, seasonId }: Pick<GetFixturesProps, "roundNumber" | "seasonId">) => {
  const userId = useUserProfileId();
  const { data: submissions } = useFixturesSubmissions({ roundNumber, seasonId, userId });
  const { data: matches } = useFixturesMatches({ roundNumber, seasonId, userId });

  if (!matches || !submissions) return { data: true };

  const numberOfMatches = matches?.length ?? 0;
  const numberOfSubmissions = submissions?.length ?? 0;

  return { data: numberOfMatches === numberOfSubmissions };
};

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
    },
  });
};

const getFixturesRounds = async (season_id: string) => {
  const { data } = await supabase
    .from("fixtures_rounds")
    .select("*")
    .eq("published", true)
    .eq("season_id", season_id)
    .order("number", { ascending: false })
    .throwOnError();

  return data;
};

export const getPublicRoundMatches = async ({ roundNumber, seasonId }: { roundNumber: number; seasonId: string }) => {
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
};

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
};

export const useFixturesRoundsList = (season_id?: string) => {
  return useQuery({
    enabled: !!season_id,
    queryKey: ["fixtures_rounds", season_id],
    queryFn: () => getFixturesRounds(season_id!),
    select: (rounds) =>
      rounds?.map((round) => ({
        title: `Runde ${round.number}`,
        value: round.number,
      })),
  });
};

const getFixturesSeasons = async () => {
  const { data: season } = await supabase
    .from("fixtures_seasons")
    .select("*")
    .eq("published", true)
    .order("ends_at", { ascending: false })
    .throwOnError();

  return season;
};

export const useFixturesSeasons = () => {
  return useQuery({
    queryKey: ["fixtures_seasons"],
    queryFn: () => getFixturesSeasons(),
    // A new season can start while the app is open; the rest of the section follows from this.
    refetchInterval: 60 * 1000,
  });
};

export const useFixturesSeasonsList = () => {
  return useQuery({
    queryKey: ["fixtures_seasons"],
    queryFn: () => getFixturesSeasons(),
    select: (season) =>
      season?.map((season) => ({
        title: season.name,
        value: season.id,
        extra: season.active ? "I gang" : undefined,
      })),
  });
};

export const useFixturesSeason = (season_id?: string) => {
  return useQuery({
    queryKey: ["fixtures_season"],
    queryFn: () => getFixturesSeasons(),
    select: (seasons) => seasons?.find((season) => season.id === season_id),
  });
};

export const useFixturesActiveSeasonId = () => {
  return useQuery({
    queryKey: ["fixtures_seasons"],
    queryFn: () => getFixturesSeasons(),
    select: (season) => season?.find((season) => season.active)?.id,
  });
};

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
};

export const usePublicNextRound = () => {
  const { data: seasonId, isLoading: seasonLoading } = useFixturesActiveSeasonId();
  const { data: round, isLoading: roundLoading } = useFixturesLatestRound();

  const roundNumber = round?.number;

  const matchesQuery = useQuery({
    queryKey: ["fixtures_public_matches", roundNumber, seasonId],
    enabled: !!roundNumber && !!seasonId,
    queryFn: () => getPublicRoundMatches({ roundNumber: roundNumber!, seasonId: seasonId! }),
  });

  const isLoading = seasonLoading || (!!seasonId && roundLoading) || (!!roundNumber && !!seasonId && matchesQuery.isLoading);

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
};

export const useUpdateFixturesSubmissions = () => {
  const userProfileId = useUserProfileId();

  return useMutation({
    mutationFn: async (submissions: Awaited<ReturnType<typeof getFixturesSubmissions>>) => {
      if (!Array.isArray(submissions)) {
        throw new Error("`submissions` is not an array");
      }

      // Only complete guesses on matches the server will still accept. A single
      // closed match or half-filled guess in the batch used to fail the whole save.
      const remainingMatches = submissions.filter((submission) => submission !== undefined && isGuessReadyToSave(submission));
      const upsertMatches = remainingMatches.map(({ match: _match, points: _points, ...submission }) => submission);

      return await supabase
        .from("fixtures_submissions")
        .upsert(upsertMatches, {
          onConflict: "user_id,match_id",
          ignoreDuplicates: false,
        })
        .throwOnError();
    },
    onSettled: (_data, error, variables) => {
      if (error) {
        log(error);
      }

      if (!Array.isArray(variables)) return;

      const { match } = variables.find(({ match }) => match.round_number) ?? {};

      if (!match) return;

      queryClient.invalidateQueries({
        queryKey: getFixturesSubmissionsQueryKey({ roundNumber: match.round_number, seasonId: match.season_id, userId: userProfileId }),
      });
    },
  });
};

/* Exactly the columns AvatarProfile needs plus the name — not `*`.
   The leaderboard ships 100 rows a page, and `*` was sending all 17 profile
   columns for each, email included: ~55 KB per page of which most was never
   rendered. It is a payload win and a privacy fix in the same edit. */
const numberOfLeaderboardItems = 100;

export type UseFixturesLeaderboardResult = UseInfiniteQueryResult<InfiniteData<FixturesLeagueMember[]>, Error>;

const getFixturesLeaderboardNextPageParam = (lastPage: FixturesLeagueMember[], allPages: FixturesLeagueMember[][]) => {
  if (!lastPage) return undefined;
  return allPages.length + 1;
};

type GetFixturesLeaderboardProps = {
  pageParam?: number;
} & FixturesLeaderboardProps;

export const getFixturesLeaderboard = async ({ pageParam = 1, roundNumber, seasonId }: GetFixturesLeaderboardProps) => {
  if (!roundNumber || !seasonId) return [];

  const from = (pageParam - 1) * numberOfLeaderboardItems;
  const to = pageParam * numberOfLeaderboardItems - 1;

  const { data } = await supabase
    .from("fixtures_stats")
    .select(
      `
      rank: overall_rank,
      points: total_points,
      user_id,
      profile:user_id (id, public_name, avatar_url, fan_of, is_member, is_legacy_member)
    `,
    )
    .eq("season_id", seasonId)
    .eq("round_number", roundNumber)
    .order("overall_rank", { ascending: true })
    .range(from, to)
    .throwOnError();

  return data;
};

type FixturesLeaderboardProps = {
  seasonId?: string;
  roundNumber?: number;
};

export const useFixturesOverallLeaderboard = ({ seasonId, roundNumber }: FixturesLeaderboardProps): UseFixturesLeaderboardResult => {
  return useInfiniteQuery({
    enabled: !!seasonId && !!roundNumber,
    queryKey: ["fixtures_stats_overall", seasonId, roundNumber],
    getNextPageParam: getFixturesLeaderboardNextPageParam,
    queryFn: ({ pageParam }) => getFixturesLeaderboard({ pageParam, seasonId, roundNumber }),
    initialPageParam: 1,
  });
};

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
        .select(
          `
          rank,
          points,
          user_id,
          profile:user_id (id, public_name, avatar_url, fan_of, is_member, is_legacy_member)
        `,
        )
        .eq("round_number", roundNumber)
        .eq("season_id", seasonId)
        .order("rank", { ascending: true })
        .range(from, to)
        .throwOnError();

      return data;
    },
    initialPageParam: 1,
  });
};

interface GetFixturesLeagueProps {
  seasonId: string;
  roundNumber: number;
}

interface GetFixturesLeagueRoundProps extends GetFixturesLeagueProps {
  leagueId: string;
}

export const getFixturesLeagues = async ({ seasonId, roundNumber }: GetFixturesLeagueProps) => {
  const { data } = await supabase
    .rpc("get_leagues_with_members", {
      _season_id: seasonId,
      _round_number: roundNumber,
    })
    .throwOnError();

  return data as FixturesLeague[];
};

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
};

export const useFixturesLeagueRound = ({ leagueId, seasonId, roundNumber }: Partial<GetFixturesLeagueRoundProps>) => {
  return useQuery({
    enabled: !!leagueId && !!seasonId && !!roundNumber,
    queryKey: ["fixtures_league_round", leagueId, seasonId, roundNumber],
    queryFn: async () => {
      if (!leagueId || !seasonId || !roundNumber) return undefined;

      const { data } = await supabase
        .rpc("get_league_round", {
          _league_id: leagueId,
          _season_id: seasonId,
          _round_number: roundNumber,
        })
        .single()
        .throwOnError();

      return data as FixturesLeague;
    },
  });
};

export const useFixturesLeagueSearch = (search: string) => {
  return useQuery({
    queryKey: ["fixtures_leagues_search", search],
    queryFn: async () => {
      if (search.length < 3) return [];

      const { data } = await supabase.from("fixtures_leagues").select("id, name").ilike("name", `%${search}%`).throwOnError();

      return data;
    },
  });
};

export const useCreateFixturesLeague = () => {
  return useMutation({
    mutationFn: async (args: Pick<Tables<"fixtures_leagues">, "name" | "password">) => {
      const { data } = await supabase.from("fixtures_leagues").insert(args).throwOnError();

      return data;
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ["fixtures_leagues"] });
    },
  });
};

export const useJoinFixturesLeague = () => {
  return useMutation({
    mutationFn: async (args: FunctionsArgs<"join_league">) => {
      await supabase.rpc("join_league", args).throwOnError();
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ["fixtures_leagues"] });
    },
  });
};

export const useLeaveFixturesLeague = () => {
  return useMutation({
    mutationFn: async (_league_id: string) => {
      await supabase.rpc("leave_league", { _league_id }).throwOnError();
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ["fixtures_leagues"] });
    },
  });
};

// delete_league / remove_league_member are newer than the checked-in
// database.types.ts. Run `pnpm types` after applying
// 20260818120000_league_admin_controls.sql and these casts can go away.
type UntypedRpc = {
  rpc: (
    fn: string,
    args: Record<string, unknown>,
  ) => {
    throwOnError: () => Promise<{ data: unknown }>;
    single: () => { throwOnError: () => Promise<{ data: unknown }> };
  };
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
};

export const useFixturesLifetimeStats = (userId: string | null) => {
  return useQuery({
    enabled: !!userId,
    queryKey: ["fixtures_lifetime_stats", userId],
    queryFn: async () => {
      const { data } = await supabase.from("fixtures_lifetime_stats").select().eq("user_id", userId!).maybeSingle().throwOnError();

      return data ?? null;
    },
  });
};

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
};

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
};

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
  AWAY = "away",
}

export interface MatchPredictionStats {
  /** How many people predicted this match. */
  total: number;
  homeWins: number;
  draws: number;
  awayWins: number;
  /** The single most-picked scoreline, or null when nobody has predicted yet. */
  top: { home: number; away: number; count: number } | null;
}

/**
 * Crowd predictions for every match in a round, keyed by match id: the
 * home/draw/away split and the most popular scoreline.
 *
 * One request for the whole round. Every match card on the play screen reads
 * from this same query, so ten cards cost one round trip rather than ten — which
 * matters twice over, because the database is in us-east-1 while nearly every
 * user is in Denmark, and because the work grows with the number of players.
 *
 * The server answers for members only. `enabled` mirrors that so free users
 * never fire a request guaranteed to come back empty; their UI shows the locked
 * state instead.
 */
export const useRoundPredictionStats = ({
  seasonId,
  roundNumber,
  enabled = true,
}: {
  seasonId?: string;
  roundNumber?: number;
  enabled?: boolean;
}) => {
  return useQuery({
    enabled: !!seasonId && !!roundNumber && enabled,
    queryKey: ["fixtures_round_prediction_stats", seasonId, roundNumber],
    /* Predictions trickle in continuously, but a percentage that is a minute
       stale is indistinguishable from a fresh one to a reader — and this is the
       query every match card on the screen shares, so refetching it eagerly
       would undo the point of batching it. */
    staleTime: 60 * 1000,
    queryFn: async (): Promise<Record<string, MatchPredictionStats>> => {
      const { data } = await (supabase as unknown as UntypedRpc)
        .rpc("get_round_prediction_stats", { _season_id: seasonId!, _round_number: roundNumber! })
        .throwOnError();

      const rows = (data ?? []) as {
        match_id: string;
        total: number;
        home_wins: number;
        draws: number;
        away_wins: number;
        top_home: number | null;
        top_away: number | null;
        top_count: number;
      }[];

      return Object.fromEntries(
        rows.map((row) => [
          row.match_id,
          {
            total: Number(row.total ?? 0),
            homeWins: Number(row.home_wins ?? 0),
            draws: Number(row.draws ?? 0),
            awayWins: Number(row.away_wins ?? 0),
            top:
              row.top_home != null && row.top_away != null
                ? { home: row.top_home, away: row.top_away, count: Number(row.top_count ?? 0) }
                : null,
          },
        ]),
      );
    },
  });
};

/**
 * @deprecated Use {@link useRoundPredictionStats}, which fetches the whole round
 * in one request instead of one request per match. Kept only so the function
 * behind it stays exercised while older native builds are still calling it.
 */
export const useMatchPredictionStats = ({ matchId, enabled = true }: { matchId?: string; enabled?: boolean }) => {
  return useQuery({
    enabled: !!matchId && enabled,
    queryKey: ["fixtures_match_prediction_stats", matchId],
    queryFn: async (): Promise<MatchPredictionStats | null> => {
      const { data } = await (supabase as unknown as UntypedRpc)
        .rpc("get_match_prediction_stats", { _match_id: matchId! })
        .single()
        .throwOnError();

      if (!data) return null;

      const row = data as {
        total: number;
        home_wins: number;
        draws: number;
        away_wins: number;
        top_home: number | null;
        top_away: number | null;
        top_count: number;
      };

      return {
        total: Number(row.total ?? 0),
        homeWins: Number(row.home_wins ?? 0),
        draws: Number(row.draws ?? 0),
        awayWins: Number(row.away_wins ?? 0),
        top: row.top_home != null && row.top_away != null ? { home: row.top_home, away: row.top_away, count: Number(row.top_count ?? 0) } : null,
      };
    },
  });
};

export interface FixturesDashboard {
  /** Club code, or null when the user supports no team. */
  fanOf: string | null;
  /** Position among supporters of the same club — null when they have no team. */
  fanRank: number | null;
  fanTotal: number | null;
  /** Rounds won outright across the whole game. */
  overallRoundWins: number;
  /** Rounds topped inside a friend league (counted per league). */
  leagueRoundWins: number;
}

/**
 * The dashboard figures the client cannot derive on its own: the caller's
 * position among fans of their own club, and their round-win trophy counts.
 *
 * Everything else on that page already comes from fixtures_stats and
 * fixtures_lifetime_stats.
 */
export const useFixturesDashboard = (seasonId?: string) => {
  const userProfileId = useUserProfileId();

  return useQuery({
    enabled: !!userProfileId && !!seasonId,
    queryKey: ["fixtures_dashboard", userProfileId, seasonId],
    queryFn: async (): Promise<FixturesDashboard | null> => {
      const { data } = await (supabase as unknown as UntypedRpc)
        .rpc("get_fixtures_dashboard", { _season_id: seasonId! })
        .single()
        .throwOnError();

      if (!data) return null;

      const row = data as {
        fan_of: string | null;
        fan_rank: number | null;
        fan_total: number | null;
        overall_round_wins: number;
        league_round_wins: number;
      };

      return {
        fanOf: row.fan_of,
        fanRank: row.fan_rank == null ? null : Number(row.fan_rank),
        fanTotal: row.fan_total == null ? null : Number(row.fan_total),
        overallRoundWins: Number(row.overall_round_wins ?? 0),
        leagueRoundWins: Number(row.league_round_wins ?? 0),
      };
    },
  });
};

// ── Player of the Week vote ─────────────────────────────────────────────────

export const getRoundPlayerVoteQueryKey = (roundId?: string) => ["fixtures_player_vote_stats", roundId] as QueryKey;

/**
 * Candidates (the MOTW lineup) + live vote counts + the caller's current pick,
 * in one call via get_round_player_vote_stats. Members only; counts only.
 */
export const useRoundPlayerVote = (roundId?: string) =>
  useQuery({
    queryKey: getRoundPlayerVoteQueryKey(roundId),
    enabled: !!roundId,
    staleTime: 30 * 1000,
    refetchInterval: 30 * 1000,
    queryFn: async (): Promise<PlayerVoteStat[]> => {
      const { data } = await supabase.rpc("get_round_player_vote_stats", { _round_id: roundId! }).throwOnError();
      return (data ?? []) as PlayerVoteStat[];
    },
  });

/** Raw candidate rows (no counts) — e.g. before a vote is open. */
export const useRoundPlayerCandidates = (roundId?: string) =>
  useQuery({
    queryKey: ["fixtures_round_players", roundId] as QueryKey,
    enabled: !!roundId,
    queryFn: async (): Promise<FixturesRoundPlayer[]> => {
      const { data } = await supabase.from("fixtures_round_players").select("*").eq("round_id", roundId!).order("name").throwOnError();
      return data ?? [];
    },
  });

/** Cast or change the current user's vote (one per round; allowed while open). */
export const useCastPlayerVote = (roundId?: string) => {
  const userId = useUserProfileId();

  return useMutation({
    mutationFn: async ({ playerId }: { playerId: string }) => {
      if (!roundId) throw new Error("No round id");
      if (!userId) throw new Error("No user id");

      await supabase
        .from("fixtures_player_votes")
        .upsert({ user_id: userId, round_id: roundId, player_id: playerId }, { onConflict: "user_id,round_id", ignoreDuplicates: false })
        .throwOnError();
    },
    onSettled: (_data, error) => {
      if (error) log(error);
      queryClient.invalidateQueries({ queryKey: getRoundPlayerVoteQueryKey(roundId) });
    },
  });
};

/**
 * The round the player vote should show: the most recent round that has synced
 * candidates, plus whether its vote is currently open. (Candidates are synced
 * only for the round whose vote is live, so this follows the admin, not the
 * fixtures schedule.)
 */
export const useActivePlayerVoteRound = () =>
  useQuery({
    queryKey: ["fixtures_player_vote_round"] as QueryKey,
    // Re-evaluate the open/closed window on its own (no server round-trip needed
    // to flip to closed once closes_at passes).
    refetchInterval: 60 * 1000,
    queryFn: async (): Promise<ActiveVoteRound | null> => {
      // Ask for the rounds directly, with a candidate COUNT per round. Never scan
      // every fixtures_round_players row: PostgREST caps responses at 1000 rows
      // and each round has ~590 candidates, so from the third voted round on the
      // open round fell past the cap and the app showed the previous one as closed.
      const { data: rounds } = await supabase
        .from("fixtures_rounds")
        .select("id, player_vote_open, player_vote_closes_at, fixtures_round_players(count)")
        .or("player_vote_open.eq.true,player_vote_closes_at.not.is.null")
        .order("player_vote_closes_at", { ascending: false, nullsFirst: false })
        .limit(20)
        .throwOnError();

      return pickPlayerVoteRound(
        (rounds ?? []).map((r) => ({
          id: r.id,
          player_vote_open: r.player_vote_open,
          player_vote_closes_at: r.player_vote_closes_at,
          candidates: (r.fixtures_round_players as unknown as { count: number }[] | null)?.[0]?.count ?? 0,
        })),
      );
    },
  });

/** Player-of-the-Week winners ("kåringer"): top-voted player per round with votes. */
export const usePlayerVoteWinners = () =>
  useQuery({
    queryKey: ["fixtures_player_vote_winners"] as QueryKey,
    queryFn: async (): Promise<PlayerVoteWinner[]> => {
      const { data } = await supabase.rpc("get_player_vote_winners").throwOnError();
      return (data ?? []) as PlayerVoteWinner[];
    },
  });
