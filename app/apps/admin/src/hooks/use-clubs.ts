'use client';

import { useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import type { ClubsResponse } from '@/app/api/clubs/route';

/** Shown for a club code that is no longer in the clubs table. */
export const FALLBACK_CLUB_COLOR = '#6b7280';

/**
 * Club names and colours for client components (charts, mostly).
 *
 * The colours here are the admin-managed ones from `public.clubs`, so a kit
 * recoloured on the Teams page shows up in the dashboard charts too — rather than
 * in the app only, with the charts still on last season's palette.
 */
export function useClubs() {
  return useQuery({
    queryKey: ['clubs'],
    queryFn: async (): Promise<ClubsResponse> => {
      const res = await fetch('/api/clubs', { cache: 'no-store' });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(json?.error || `Failed to load clubs (${res.status})`);
      return json.data as ClubsResponse;
    },
    staleTime: 5 * 60 * 1000
  });
}

/**
 * `code -> primary colour`, with a neutral grey for anything unrecognised.
 *
 * Returns a lookup function rather than a map so callers stay unchanged while the
 * request is still in flight: an early chart render gets grey and recolours once
 * the clubs arrive, instead of throwing on an undefined entry.
 */
export function useClubColor() {
  const { data } = useClubs();

  // Stable across renders so callers can list it in a useMemo dependency array
  // and actually get memoisation, rather than recomputing on every render.
  return useMemo(() => {
    const byCode = new Map((data?.clubs ?? []).map((club) => [club.code, club.background_from]));
    return (code: string | null | undefined) => (code && byCode.get(code)) || FALLBACK_CLUB_COLOR;
  }, [data]);
}
