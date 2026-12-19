import type { Tables, TablesInsert } from "../_types/database.types.ts";
import { matchFinishedStates } from "./didMatchFinish.ts";

/** How long after kick-off a finished match is still re-checked for late Sportmonks corrections. */
export const RECHECK_FINISHED_HOURS = 6;

type Row = Pick<Tables<"fixtures_matches">, "sportmonks_id" | "home" | "away" | "home_score" | "away_score" | "state" | "starts_at">;

/** Sportmonks kick-offs ("2026-12-19 15:00:00") are UTC without a zone; DB values carry one. */
const utcMs = (t: string) => new Date(/[zZ]|[+-]\d\d:?\d\d$/.test(t) ? t : `${t.replace(" ", "T")}Z`).getTime();

const isFinished = (state?: number | null) => typeof state === "number" && matchFinishedStates.includes(state);

/**
 * Split freshly fetched fixtures into what to write and who to congratulate.
 * - changed: anything that differs from the stored row (only these are upserted,
 *   so the rescoring trigger fires on real changes, not every minute).
 * - justFinished: matches that became finished in this run — the only ones that
 *   send "correct result" pushes, so re-checking finished matches never re-sends.
 */
export const selectFixtureChanges = (rows: Row[], fixtures: TablesInsert<"fixtures_matches">[]) => {
  const bySportmonksId = new Map(rows.map((r) => [r.sportmonks_id, r]));
  const changed: TablesInsert<"fixtures_matches">[] = [];
  const justFinished: TablesInsert<"fixtures_matches">[] = [];

  for (const f of fixtures) {
    const row = bySportmonksId.get(f.sportmonks_id);
    const differs = !row ||
      row.home_score !== f.home_score || row.away_score !== f.away_score ||
      row.state !== f.state || row.home !== f.home || row.away !== f.away ||
      utcMs(row.starts_at) !== utcMs(f.starts_at);
    if (differs) changed.push(f);
    if (isFinished(f.state) && !isFinished(row?.state)) justFinished.push(f);
  }

  return { changed, justFinished };
};
