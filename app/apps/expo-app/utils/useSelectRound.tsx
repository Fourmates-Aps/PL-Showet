import { useFixturesRounds, useFixturesSeason } from "@/api/fixtures";
import { Icon } from "@/components/icon/Icon";
import { Pressable } from "@/components/Pressable";
import { Row } from "@/components/Row";
import { Text } from "@/components/text/Text";
import { useEffect, useReducer } from "react";
import { StyleSheet } from "react-native-unistyles";

interface UseSelectRoundProps {
  seasonId?: string;
  activeOnly?: boolean;
}

export const useSelectRound = ({ seasonId, activeOnly = false }: UseSelectRoundProps) => {
  const { data: season } = useFixturesSeason(seasonId);
  const { data: rounds, refetch: refetchRounds } = useFixturesRounds(seasonId, activeOnly);

  const [roundIndex, updateRoundIndex] = useReducer((index: number, action: { type: "prev" | "next" | "reset" }) => {
    if (!rounds) {
      return index;
    }

    if (action.type === "reset") {
      return 0;
    }

    if (action.type === "next" && index > 0) {
      return index - 1;
    }

    if (action.type === "prev" && index < rounds.length - 1) {
      return index + 1;
    }

    return index;
  }, 0);

  useEffect(() => {
    updateRoundIndex({ type: "reset" });
  }, [seasonId]);

  const round = rounds?.[roundIndex] ?? null;
  const roundNumber = round?.number;

  const prefix = season && !season.active ? `${season.name} - ` : "";

  const isNextRoundButtonEnabled = roundIndex > 0;
  const isPreviousRoundButtonEnabled = roundIndex < (rounds?.length ?? 0) - 1;

  const SelectRound = () => (
    <Row style={styles.container}>
      <Pressable
        style={styles.icon({ enabled: isPreviousRoundButtonEnabled })}
        disabled={!isPreviousRoundButtonEnabled}
        onPress={() => updateRoundIndex({ type: "prev" })}
      >
        <Icon name="ArrowLeft" />
      </Pressable>

      <Text>
        {prefix}Runde {round?.number}
      </Text>

      <Pressable
        style={styles.icon({ enabled: isNextRoundButtonEnabled })}
        disabled={!isNextRoundButtonEnabled}
        onPress={() => updateRoundIndex({ type: "next" })}
      >
        <Icon name="ArrowRight" />
      </Pressable>
    </Row>
  );

  return {
    SelectRound,
    roundIndex,
    round,
    roundNumber,
    refetchRounds,
  };
};

const styles = StyleSheet.create((theme) => ({
  container: {
    justifyContent: "space-between",
    marginBottom: theme.spacing.core[100],
    maxWidth: theme.dimension.core[2400],
    width: "90%",
    alignSelf: "center",
    paddingHorizontal: theme.spacing.page.horizontal,
  },
  icon: ({ enabled }: { enabled: boolean }) => ({
    opacity: enabled ? 1 : 0.5,
  }),
}));
