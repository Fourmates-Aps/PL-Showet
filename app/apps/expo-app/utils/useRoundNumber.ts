import { useFixturesActiveSeasonRounds } from "@/api/fixtures";
import { useMemo } from "react";

export const useRoundNumber = () => {
  const { data: rounds } = useFixturesActiveSeasonRounds();
  
  return useMemo(() => {
    if (!rounds) return { data: undefined };

    // Find the latest round that that did already start (deadline passed)
    const index = rounds?.findIndex((round) => round.starts_at < new Date().toISOString());

    if (index === -1 || !index) return { data: rounds?.[0]?.number };

    return { data: rounds?.[index]?.number };
  }, [rounds]);
};