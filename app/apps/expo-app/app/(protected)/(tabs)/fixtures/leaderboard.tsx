import { useFixturesOverallLeaderboard, useFixturesRoundLeaderboard, useFixturesStats } from "@/api/fixtures";
import { useUserProfileId } from "@/api/profile";
import { LeaderboardType, LeagueTable } from "@/components/fixtures/LeagueTable";
import { useMediaPlayer } from "@/components/mediaPlayer/useMediaPlayer";
import { Screen } from "@/components/Screen";
import { useExtractedLocalSearchParams } from "@/utils/useRouteId";
import { useSelectRound } from "@/utils/useSelectRound";
import { useSelectSeason } from "@/utils/useSelectSeason";
import { router } from "expo-router";
import { useEffect, useMemo } from "react";

type Props = {
  handleSelect: (value: LeaderboardType) => void;
  children: React.ReactNode;
  seasonId?: string;
  roundNumber?: number;
};

const LeaderboardOverall = ({ handleSelect, children, seasonId, roundNumber }: Props) => {
  const profileId = useUserProfileId();
  const { data: stats } = useFixturesStats({ userId: profileId, seasonId });

  const { fetchNextPage, isFetching, refetch, data } = useFixturesOverallLeaderboard({
    seasonId,
    roundNumber,
  });
  const { collapse } = useMediaPlayer();

  /* Prefetch the round data after the overall data is loaded */
  useFixturesRoundLeaderboard({ seasonId: data ? seasonId : undefined, roundNumber });

  const rank = useMemo(() => stats?.find((stat) => stat.round_number === roundNumber)?.overall_rank, [stats, roundNumber, seasonId]);
  const points = useMemo(() => stats?.find((stat) => stat.round_number === roundNumber)?.total_points, [stats, roundNumber, seasonId]);
  const members = useMemo(() => data?.pages?.flat(), [data]);

  useEffect(() => {
    collapse();
  }, []);

  return (
    <Screen variant="bare" scrollEnabled={false}>
      {children}
      <LeagueTable
        members={members}
        rank={rank}
        points={points}
        type="overall"
        onRadioGroupSelect={handleSelect}
        fetchNextPage={fetchNextPage}
        isFetching={isFetching}
        onRefresh={refetch}
        shouldDisplayLastPlaceIcon={false}
      />
    </Screen>
  );
};

const LeaderboardRound = ({ handleSelect, children, seasonId, roundNumber }: Props) => {
  const profileId = useUserProfileId();
  const { data: stats } = useFixturesStats({ userId: profileId, seasonId });

  const { data, fetchNextPage, isFetching, refetch } = useFixturesRoundLeaderboard({
    seasonId,
    roundNumber,
  });

  const rank = useMemo(() => stats?.find((stat) => stat.round_number === roundNumber)?.rank, [stats, roundNumber, seasonId]);
  const points = useMemo(() => stats?.find((stat) => stat.round_number === roundNumber)?.points, [stats, roundNumber, seasonId]);
  const members = useMemo(() => data?.pages?.flat(), [data]);

  return (
    <Screen variant="bare" scrollEnabled={false}>
      {children}
      <LeagueTable
        members={members}
        rank={rank}
        points={points}
        type="round"
        onRadioGroupSelect={handleSelect}
        fetchNextPage={fetchNextPage}
        isFetching={isFetching}
        onRefresh={refetch}
        shouldDisplayLastPlaceIcon={false}
      />
    </Screen>
  );
};

export default function Leaderboard() {
  const { type = "overall" } = useExtractedLocalSearchParams();
  const { SelectSeasonModal, seasonId } = useSelectSeason();
  const { SelectRound, roundNumber } = useSelectRound({ seasonId, activeOnly: true });

  const handleSelect = (value: LeaderboardType) => {
    router.replace({
      pathname: `/fixtures/leaderboard`,
      params: { type: value },
    });
  };

  if (type === "round") {
    return (
      <LeaderboardRound handleSelect={handleSelect} seasonId={seasonId} roundNumber={roundNumber}>
        <SelectRound />
        <SelectSeasonModal />
      </LeaderboardRound>
    );
  }

  return (
    <LeaderboardOverall handleSelect={handleSelect} seasonId={seasonId} roundNumber={roundNumber}>
      <SelectRound />
      <SelectSeasonModal />
    </LeaderboardOverall>
  );
}
