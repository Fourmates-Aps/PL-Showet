import { Database, Tables } from "auth/supabase/database.types";
import { Profile } from "./Profile";

type Functions<T> = T extends keyof Database["public"]["Functions"] ? Database["public"]["Functions"][T] : never;
export type FunctionsArgs<T> = Functions<T>["Args"];
export type FunctionsReturns<T> = Functions<T>["Returns"];

export type FixturesStats = Tables<"fixtures_stats">;
export type FixturesSubmission = Tables<"fixtures_submissions">;
export type FixturesMatch = Tables<"fixtures_matches"> & { points?: number };
export type FixturesRound = Tables<"fixtures_rounds">;
export type FixturesSeason = Tables<"fixtures_seasons">;
export type FixturesTournament = Tables<"fixtures_tournaments">;

export type FixturesLeagueData = Omit<FunctionsReturns<"get_leagues_with_members">[number], "members" | "password"> & {
  password: string | null;
};

export type FixturesLeagueMember = {
  user_id: string;
  rank: number;
  points: number;
  profile: Profile | null;
};

export type FixturesLeague = FixturesLeagueData & {
  members?: FixturesLeagueMember[];
};

export type FixturesMatchdays = Record<string, FixturesMatch[]>;

