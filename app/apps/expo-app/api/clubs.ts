import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/supabase/client";
import { ClubRow, getClubRows, primeClubCache } from "@/utils/clubCache";

export type { ClubLeague, ClubRow } from "@/utils/clubCache";

export const getClubs = async (): Promise<ClubRow[]> => {
  const { data } = await supabase.from("clubs").select("*").order("sort_order", { ascending: true }).throwOnError();

  return (data ?? []) as unknown as ClubRow[];
};

/**
 * Loads the admin-managed club list and primes the synchronous cache that
 * `getClub` reads from. Mounted once at the app root; every other consumer goes
 * through `getClub` or `useClubPicker` rather than calling this again.
 */
export const useClubs = () => {
  return useQuery({
    queryKey: ["clubs"],
    queryFn: getClubs,
    // Branding changes rarely, and a stale colour is harmless — no need to
    // re-fetch this on every screen focus.
    staleTime: 30 * 60 * 1000,
    /* One retry, not the default three. The failure that matters here is a build
       running against a backend without the clubs table, and retrying a 404 just
       burns three requests on every app start before the bundled colours — which
       were already on screen — are accepted as the answer. */
    retry: 1,
    select: (rows) => {
      primeClubCache(rows);
      return rows;
    },
  });
};

/**
 * The clubs a user may pick as their favourite, split by league.
 *
 * Retired clubs (`active = false`) drop out of the picker but keep working
 * everywhere else — an admin retiring a club must not blank out the badge of
 * everyone who already supports it.
 */
export const useClubPicker = () => {
  const { data, isLoading, isError } = useClubs();

  /* `getClubRows` falls back to the list bundled with this build when the request
     has not landed — or has failed outright, e.g. a build running against a
     backend without the clubs table. An empty team picker with no explanation is
     the one outcome worth engineering around here. */
  const active = (data ?? getClubRows()).filter((club) => club.active);

  return {
    // Only a genuine wait counts as loading; a failed request falls through to the
    // bundled clubs, and showing a spinner over them would never resolve.
    isLoading: isLoading && !isError,
    premierLeague: active.filter((club) => club.league === "premier_league"),
    championship: active.filter((club) => club.league === "championship"),
    // Clubs an admin added without choosing a league still need somewhere to go,
    // otherwise they would be invisible in the picker with no obvious cause.
    unassigned: active.filter((club) => !club.league),
  };
};
