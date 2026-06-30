import { Tables } from "./database.types.ts";
import { Data } from "./data.ts";
import { SportmonksMatch } from "./sportmonks.types.ts";

export type NextRoundProps = Omit<Tables<"fixtures_rounds">, "published">

export type GetFixturesProps = {
  rows?: Data<Tables<"fixtures_matches">[]>;
  matches: SportmonksMatch[];
  round?: Pick<Tables<"fixtures_rounds">, "id" | "number" | "season_id">
}
