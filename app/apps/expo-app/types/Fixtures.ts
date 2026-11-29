import { Database, Tables } from "auth/supabase/database.types";
// `import type` so this never becomes a runtime import: a types file pulling in
// a component module would be a needless edge of the dependency graph.
import type { AvatarProfile } from "@/components/Avatar";

type Functions<T> = T extends keyof Database["public"]["Functions"] ? Database["public"]["Functions"][T] : never;
export type FunctionsArgs<T> = Functions<T>["Args"];
export type FunctionsReturns<T> = Functions<T>["Returns"];

export type FixturesStats = Tables<"fixtures_stats">;
export type FixturesSubmission = Tables<"fixtures_submissions">;
export type FixturesMatch = Tables<"fixtures_matches"> & { points?: number };
export type FixturesRound = Tables<"fixtures_rounds">;
export type FixturesSeason = Tables<"fixtures_seasons">;
export type FixturesTournament = Tables<"fixtures_tournaments">;
export type FixturesRoundPlayer = Tables<"fixtures_round_players">;
export type PlayerVoteStat = FunctionsReturns<"get_round_player_vote_stats">[number];
export type PlayerVoteWinner = FunctionsReturns<"get_player_vote_winners">[number];

export type FixturesLeagueData = Omit<FunctionsReturns<"get_leagues_with_members">[number], "members" | "password"> & {
  password: string | null;
};

export type FixturesLeagueMember = {
  user_id: string;
  rank: number;
  points: number;
  /* Narrowed from the full profile row on purpose. The leaderboard queries only
     select these columns now, so typing it as a whole Profile would let a screen
     read a field that is no longer in the response and fail at runtime instead
     of at compile time. */
  profile: AvatarProfile | null;
};

export type FixturesLeague = FixturesLeagueData & {
  members?: FixturesLeagueMember[];
};

export type FixturesMatchdays = Record<string, FixturesMatch[]>;
