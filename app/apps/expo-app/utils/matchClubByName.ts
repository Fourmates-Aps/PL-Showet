import { Club, ClubName, clubs } from "@/types/club";
import { getCachedClubRows } from "@/utils/clubCache";

/**
 * Resolve a free-text team name from the Travel Sense feed (e.g. "Liverpool FC",
 * "Tottenham", "Leeds United") to one of the app's `Club` codes. The feed has no
 * club codes — only match titles like "Home - Away" — so the Rejser page derives
 * the card colour, team filter and league bucket by matching each side's name
 * against the `clubs` map here.
 *
 * Matching is intentionally forgiving: names are normalised (lower-cased,
 * diacritics stripped, trailing "FC"/"AFC"/"CF" removed) and compared against
 * each club's `name` and `longName`, allowing a word-boundary prefix match so
 * "Liverpool" ↔ "Liverpool FC" and "Tottenham" ↔ "Tottenham Hotspur" both hit.
 */

const normalize = (raw: string): string =>
  raw
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase()
    .replace(/&/g, " and ")
    .replace(/[^a-z0-9 ]/g, " ")
    .replace(/\b(fc|afc|cf|sc)\b/g, " ")
    .replace(/\s+/g, " ")
    .trim();

// Manual aliases for feed spellings that don't share a prefix with either the
// short `name` or `longName` (e.g. "Man Utd" → Manchester United).
const ALIASES: Record<string, ClubName> = {
  "man utd": "MUN",
  "man united": "MUN",
  "man city": "MCI",
  spurs: "TOT",
  wolverhampton: "WOL",
  "brighton hove albion": "BHA",
  "nottm forest": "NFO",
};

// Clubs deliberately hidden from the Rejser filter/categories (product decision).
// Excluded from matching, so they never surface a team chip and a trip whose only
// recognised English side is one of these drops out.
const TRAVEL_EXCLUDED_CODES = new Set<ClubName>(["STO", "WAT", "SHU", "BUR"]);

/* code → normalized candidate strings.
 *
 * Built from the admin-managed club list once it has loaded, so a club added in
 * the backend starts matching trips without an app release; until then, from the
 * bundled map. Rebuilt only when that list actually changes — this runs per
 * feed item, and re-normalising every club name each time would be wasteful. */
type Candidate = { code: ClubName; cand: string };

let candidateCache: Candidate[] | null = null;
let candidateSource: unknown = null;

const buildCandidates = (entries: [ClubName, Pick<Club, "name" | "longName">][]): Candidate[] => {
  const out: Candidate[] = [];
  entries.forEach(([code, club]) => {
    if (TRAVEL_EXCLUDED_CODES.has(code)) return;
    for (const cand of new Set([normalize(club.name), normalize(club.longName)])) {
      if (cand.length >= 3) out.push({ code, cand });
    }
  });
  // Longest candidate first so "manchester united" wins over any shorter prefix.
  return out.sort((a, b) => b.cand.length - a.cand.length);
};

const getCandidates = (): Candidate[] => {
  const rows = getCachedClubRows();
  if (candidateCache && candidateSource === rows) return candidateCache;

  candidateSource = rows;
  candidateCache = rows
    ? buildCandidates(rows.map((row) => [row.code, { name: row.name, longName: row.long_name }]))
    : buildCandidates(Object.entries(clubs) as [ClubName, Club][]);

  return candidateCache;
};

/** Fallback for which English clubs are in the Premier League, used only until
 *  the clubs table has loaded — after that, `clubs.league` decides, so
 *  promotion and relegation is an admin edit rather than a code change.
 *  Snapshot of 2026/27; the Travel Sense feed carries no league field of its own. */
const PREMIER_LEAGUE_FALLBACK: ReadonlySet<ClubName> = new Set<ClubName>([
  "ARS",
  "AVL",
  "BOU",
  "BRE",
  "BHA",
  "CHE",
  "COV",
  "CRY",
  "EVE",
  "FUL",
  "HUL",
  "IPS",
  "LEE",
  "LIV",
  "MCI",
  "MUN",
  "NEW",
  "NFO",
  "SUN",
  "TOT",
]);

/** Is this club in the Premier League? Answers from the clubs table when loaded. */
export const isPremierLeagueClub = (code: ClubName): boolean => {
  const row = getCachedClubRows()?.find((c) => c.code === code);
  if (row) return row.league === "premier_league";
  return PREMIER_LEAGUE_FALLBACK.has(code);
};

export const matchEnglishClub = (name: string | null | undefined): ClubName | null => {
  if (!name) return null;
  const q = normalize(name);
  if (!q) return null;

  if (ALIASES[q]) return TRAVEL_EXCLUDED_CODES.has(ALIASES[q]) ? null : ALIASES[q];

  // Exact match first, then word-boundary prefix in either direction.
  for (const { code, cand } of getCandidates()) {
    if (cand === q) return code;
  }
  for (const { code, cand } of getCandidates()) {
    if (q.startsWith(cand + " ") || cand.startsWith(q + " ")) return code;
  }
  return null;
};
