import { Club, ClubName, clubs as bundledClubs } from "@/types/club";

export type ClubLeague = "premier_league" | "championship";

/** One row of `public.clubs` — the admin-editable source of truth. */
export interface ClubRow {
  code: string;
  name: string;
  long_name: string;
  league: ClubLeague | null;
  background_from: string;
  background_to: string;
  foreground: string;
  submission: string | null;
  background_opacity: number | null;
  sort_order: number;
  active: boolean;
}

/**
 * Clubs live in the database so admins can recolour and add teams without a
 * developer or an app release (migration 20260820160000_clubs_table.sql).
 *
 * The friction: the app reads club colours *synchronously* in a couple of dozen
 * places (`getClub(code).colors`), and a database read is asynchronous. Rather
 * than turn every one of those into a loading state, `api/clubs.ts` writes the
 * fetched rows into this module-level cache and `getClub` consults it first,
 * falling back to the bundled map until the fetch lands.
 *
 * So a screen painted in the first moments of app start shows the built-in
 * colours and then settles onto the live ones. That is the right trade here:
 * instant paint, never a spinner where a club badge should be, and an admin's
 * colour change reaching users on their next launch.
 *
 * This module deliberately has no dependencies beyond the bundled club map —
 * keeping React Query and the Supabase client out of the import graph of every
 * component that just wants a hex value.
 */
let byCode: Record<string, Club> = {};
let rows: ClubRow[] | null = null;

const toClub = (row: ClubRow): Club => {
  /* Logos stay bundled. Only a couple of screens render a crest, some clubs
     already ship without a badge, and club crests are copyrighted — so a club
     an admin adds inherits the placeholder rather than blocking on artwork. */
  const bundled = bundledClubs[row.code as ClubName];

  return {
    name: row.name,
    longName: row.long_name,
    logo: bundled?.logo ?? require("@/assets/images/clubs/wol.png"),
    id: bundled?.id ?? 0,
    databaseId: bundled?.databaseId ?? row.code,
    colors: {
      background: [row.background_from, row.background_to],
      stops: [0, 1],
      foreground: row.foreground,
      submission: row.submission ?? undefined,
      backgroundOpacity: row.background_opacity ?? undefined,
    },
  };
};

/** Called by `useClubs` once the list arrives. */
export const primeClubCache = (list: ClubRow[]) => {
  rows = list;
  byCode = Object.fromEntries(list.map((row) => [row.code, toClub(row)]));
};

/** Synchronous lookup. Undefined until the fetch lands, or for unknown codes. */
export const getCachedClub = (code: string): Club | undefined => byCode[code];

/** Every club the database knows, in display order. Null before the first fetch. */
export const getCachedClubRows = (): ClubRow[] | null => rows;

/* Which league each bundled club was in when this build shipped.
   Only ever consulted when the clubs table is unreachable — a stale build against
   an older backend, or the request simply failing. Without it the favourite-team
   picker would render as a blank page in exactly that situation, which is a much
   worse failure than a season-old league split. */
const BUNDLED_PREMIER_LEAGUE = new Set("ARS AVL BOU BRE BHA CHE COV CRY EVE FUL HUL IPS LEE LIV MCI MUN NEW NFO SUN TOT".split(" "));

const bundledRows = (): ClubRow[] =>
  Object.entries(bundledClubs).map(([code, club], index) => ({
    code,
    name: club.name,
    long_name: club.longName,
    league: BUNDLED_PREMIER_LEAGUE.has(code) ? "premier_league" : "championship",
    background_from: String(club.colors.background?.[0] ?? "#2D0539"),
    background_to: String(club.colors.background?.[1] ?? "#1A0028"),
    foreground: club.colors.foreground,
    submission: club.colors.submission ?? null,
    background_opacity: club.colors.backgroundOpacity == null ? null : Number(club.colors.backgroundOpacity),
    sort_order: index * 10,
    active: true,
  }));

/** The club list, from the database when it has loaded and from this build otherwise. */
export const getClubRows = (): ClubRow[] => rows ?? bundledRows();
