import {
  useDeleteFixturesLeague,
  useFixturesActiveSeasonId,
  useFixturesLeagueRound,
  useFixturesLeagues,
  useLeaveFixturesLeague,
  useRemoveFixturesLeagueMember,
} from "@/api/fixtures";
import { useUserProfileId } from "@/api/profile";
import { LeaderboardType, LeagueTable } from "@/components/fixtures/LeagueTable";
import { LoadingPrimaryLarge } from "@/components/Loading";
import { Pressable } from "@/components/Pressable";
import { Screen } from "@/components/Screen";
import { Text } from "@/components/text/Text";
import { showToast } from "@/components/Toast";
import { FixturesLeague } from "@/types/Fixtures";
import { useExtractedLocalSearchParams } from "@/utils/useRouteId";
import { useSelectRound } from "@/utils/useSelectRound";
import { router, useNavigation } from "expo-router";
import { View } from "react-native";
import { StyleSheet } from "react-native-unistyles";
import { useEffect, useMemo } from "react";

type Props = {
  handleSelect: (type: LeaderboardType) => void;
  league?: FixturesLeague;
  children: React.ReactNode;
  seasonId?: string;
  roundNumber?: number;
  onRemoveMember?: (member: NonNullable<FixturesLeague["members"]>[number]) => void;
};

export const LeagueOverall = ({ handleSelect, league, children, seasonId, roundNumber, onRemoveMember }: Props) => {
  const { id: leagueId } = useExtractedLocalSearchParams();
  const { isFetching, refetch } = useFixturesLeagues({ seasonId, roundNumber });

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
        onRemoveMember={onRemoveMember}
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
      />
    </>
  );
};

export default function League() {
  const navigation = useNavigation();
  const { id, type = "overall" } = useExtractedLocalSearchParams();
  const selfId = useUserProfileId();
  const { mutateAsync: leaveLeague } = useLeaveFixturesLeague();
  const { mutateAsync: deleteLeague } = useDeleteFixturesLeague();
  const { mutateAsync: removeMember } = useRemoveFixturesLeagueMember();
  const { data: seasonId } = useFixturesActiveSeasonId();
  const { SelectRound, roundNumber } = useSelectRound({ seasonId });
  const { data, isFetched } = useFixturesLeagues({ seasonId, roundNumber });

  const league = useMemo(() => data && data.find((league) => league.id === id), [data, id]);

  const handleSelect = (type: LeaderboardType) => {
    router.navigate({
      pathname: "/fixtures/league/[id]",
      params: { id, type },
    });
  };

  const handleLeaveLeague = async () => {
    const name = league?.name;
    if (!window.confirm(`Er du sikker på, at du vil forlade "${name ?? "ligaen"}"?`)) return;
    try {
      await leaveLeague(id);
      showToast({
        text: name ? `Du har nu forladt "${name}"` : "Du har nu forladt ligaen",
        status: "success",
      });
      router.replace("/fixtures/league");
    } catch {
      showToast({ text: "Kunne ikke forlade ligaen. Prøv igen.", status: "error" });
    }
  };

  // Host only. The server re-checks — hiding the button is presentation, not security.
  const handleDeleteLeague = async () => {
    const name = league?.name ?? "ligaen";
    if (!window.confirm(`Slet "${name}"? Ligaen forsvinder for alle medlemmer. Dette kan ikke fortrydes.`)) return;
    try {
      await deleteLeague(id);
      showToast({ text: `"${name}" er slettet`, status: "success" });
      router.replace("/fixtures/league");
    } catch {
      showToast({ text: "Kunne ikke slette ligaen. Prøv igen.", status: "error" });
    }
  };

  const handleRemoveMember = async (member: NonNullable<FixturesLeague["members"]>[number]) => {
    const memberName = member.profile?.public_name ?? "dette medlem";
    if (!window.confirm(`Fjern ${memberName} fra "${league?.name ?? "ligaen"}"?`)) return;
    try {
      await removeMember({ leagueId: id, userId: member.user_id });
      showToast({ text: `${memberName} er fjernet fra ligaen`, status: "success" });
    } catch {
      showToast({ text: "Kunne ikke fjerne medlemmet. Prøv igen.", status: "error" });
    }
  };

  useEffect(() => {
    if (league) {
      navigation.setOptions({ title: league.name });
    }
  }, [league]);

  // Nothing to show yet: the season/round are still resolving, or the leagues
  // request has not come back. A disabled react-query reports isLoading === false,
  // so without this the screen would claim "not found" before it had even asked.
  if (!seasonId || !roundNumber || !isFetched) {
    return (
      <Screen variant="bare" center>
        <LoadingPrimaryLarge />
      </Screen>
    );
  }

  if (!league) {
    return (
      <Screen variant="bare" center>
        <Text align="center">Ingen liga fundet</Text>
      </Screen>
    );
  }

  const isHost = !!selfId && league.host === selfId;

  // The owner gets no leave option. Handing the league to an arbitrary member
  // behind their back is surprising, so their way out is to delete it outright.
  const leagueActions = (
    <View style={styles.actions}>
      {isHost ? (
        <Pressable style={styles.actionButton} onPress={handleDeleteLeague}>
          <Text variant="bold" color="primary">
            Slet liga
          </Text>
        </Pressable>
      ) : (
        <Pressable style={styles.actionButton} onPress={handleLeaveLeague}>
          <Text variant="bold" color="primary">
            Forlad liga
          </Text>
        </Pressable>
      )}
    </View>
  );

  return (
    <Screen variant="bare" scrollEnabled={false}>
      {type === "overall" && (
        <LeagueOverall
          handleSelect={handleSelect}
          league={league}
          seasonId={seasonId}
          roundNumber={roundNumber}
          onRemoveMember={isHost ? handleRemoveMember : undefined}
        >
          <SelectRound />
          {leagueActions}
        </LeagueOverall>
      )}
      {type === "round" && (
        <LeagueRound handleSelect={handleSelect} league={league} seasonId={seasonId} roundNumber={roundNumber}>
          <SelectRound />
          {leagueActions}
        </LeagueRound>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create((theme) => ({
  actions: {
    flexDirection: "row",
    justifyContent: "flex-end",
    gap: theme.spacing.core["100"],
    paddingHorizontal: theme.spacing.core["200"],
    paddingBottom: theme.spacing.core["100"],
  },
  // Destructive actions read as destructive. background.attention is the theme
  // red; foreground.primary is the light text that sits on it legibly.
  actionButton: {
    paddingHorizontal: theme.spacing.core["150"],
    paddingVertical: theme.spacing.core["100"],
    borderRadius: theme.dimension.borderRadius.small,
    backgroundColor: theme.color.background.attention,
  },
}));
