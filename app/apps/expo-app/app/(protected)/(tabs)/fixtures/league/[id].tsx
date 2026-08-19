import { useFixturesLeagueRound, useFixturesLeagues, useLeaveFixturesLeague } from "@/api/fixtures";
import { LeaderboardType, LeagueTable } from "@/components/fixtures/LeagueTable";
import { Modal } from "@/components/Modal/Modal";
import { Screen } from "@/components/Screen";
import { Text } from "@/components/text/Text";
import { showToast } from "@/components/Toast";
import { FixturesLeague } from "@/types/Fixtures";
import { useExtractedLocalSearchParams } from "@/utils/useRouteId";
import { useSelectRound } from "@/utils/useSelectRound";
import { useSelectSeason } from "@/utils/useSelectSeason";
import { wait } from "@/utils/wait";
import { BottomSheetModal } from "@gorhom/bottom-sheet";
import { router, useNavigation } from "expo-router";
import { useEffect, useMemo, useRef } from "react";

type Props = {
  handleSelect: (type: LeaderboardType) => void;
  league?: FixturesLeague;
  children: React.ReactNode;
  seasonId?: string;
  roundNumber?: number;
};

export const LeagueOverall = ({ handleSelect, league, children, seasonId, roundNumber }: Props) => {
  const { id: leagueId } = useExtractedLocalSearchParams();
  const { isFetching, refetch } = useFixturesLeagues({ seasonId, roundNumber });

  /* Prefetch the round data */
  useFixturesLeagueRound({ leagueId, seasonId, roundNumber });

  const key = `${leagueId}-${seasonId}-${roundNumber}`;

  return (
    <>
      {children}
      <LeagueTable
        {...league}
        key={key}
        isFetching={isFetching}
        type="overall"
        onRefresh={refetch}
        onRadioGroupSelect={handleSelect}
        shouldDisplayLastPlaceIcon={true}
        shouldDisplayLeaderIcon={true}
      />
    </>
  );
};

export const LeagueRound = ({ handleSelect, children, seasonId, roundNumber }: Props) => {
  const { id: leagueId } = useExtractedLocalSearchParams();
  const { data: league, isFetching, refetch } = useFixturesLeagueRound({ leagueId, seasonId, roundNumber });

  return (
    <>
      {children}
      <LeagueTable
        {...league}
        isFetching={isFetching}
        type="round"
        onRefresh={refetch}
        onRadioGroupSelect={handleSelect}
        shouldDisplayLastPlaceIcon={true}
        shouldDisplayLeaderIcon={true}
      />
    </>
  );
};

export default function League() {
  const navigation = useNavigation();
  const { id, type = "overall" } = useExtractedLocalSearchParams();
  const { mutateAsync: leaveLeague } = useLeaveFixturesLeague();
  const modalRef = useRef<BottomSheetModal>(null);
  const { SelectSeasonModal, seasonId } = useSelectSeason();
  const { SelectRound, roundNumber } = useSelectRound({ seasonId, activeOnly: true });
  const { data, isLoading } = useFixturesLeagues({ seasonId, roundNumber });

  const league = useMemo(() => data && data.find((league) => league.id === id), [data, id]);

  const handleSelect = (type: LeaderboardType) => {
    router.navigate({
      pathname: "/fixtures/league/[id]",
      params: { id, type },
    });
  };

  const handleLeaveLeague = async () => {
    const name = league?.name;

    router.back();

    await wait(500);
    await leaveLeague(id);

    showToast({
      text: name ? `Du har nu forladt "${name}"` : "Du har nu forladt ligaen",
      status: "success",
    });
  };

  useEffect(() => {
    if (league) {
      navigation.setOptions({ title: league.name });
    }
  }, [league]);

  if (!league && !isLoading) {
    return (
      <Screen variant="bare" center>
        <Text align="center">Ingen liga fundet</Text>
      </Screen>
    );
  }

  return (
    <Screen variant="bare" scrollEnabled={false}>
      {type === "overall" && (
        <LeagueOverall handleSelect={handleSelect} league={league} seasonId={seasonId} roundNumber={roundNumber}>
          <SelectSeasonModal />
          <SelectRound />
        </LeagueOverall>
      )}
      {type === "round" && (
        <LeagueRound handleSelect={handleSelect} league={league} seasonId={seasonId} roundNumber={roundNumber}>
          <SelectSeasonModal />
          <SelectRound />
        </LeagueRound>
      )}

      <Modal
        ref={modalRef}
        title="Er du sikker på, at du vil forlade ligaen?"
        primaryButtonProps={{
          onPress: () => modalRef.current?.dismiss(),
          children: "Forbliv i liga",
          iconProps: { name: "InfoCircle", hidden: true },
        }}
        secondaryButtonProps={{
          onPress: handleLeaveLeague,
          children: "Forlad liga",
        }}
      />
    </Screen>
  );
}
