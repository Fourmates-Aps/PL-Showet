import { useHasStartedFixturesMatch, useHasSubmissionsForAllMatches } from "@/api/fixtures";
import { useSubscribe } from "@/services/subscription/useSubscribe";
import { track } from "@/tracking";
import { FixturesRound } from "@/types/Fixtures";
import { didRoundEnd } from "@/utils/didRoundEnd";
import { didRoundStart } from "@/utils/didRoundStart";
import { useIsMember } from "@/utils/useUserProfile";
import { Duration, formatDuration, intervalToDuration } from "date-fns";
import { da } from "date-fns/locale/da";
import { useEffect, useState } from "react";
import { Message } from "../Message";
import { StyleSheet } from "react-native-unistyles";

type CountdownProps = {
  round: FixturesRound;
};

const frequency = 60 * 1000;

const getFormattedTimeLeft = (currentTime: number, timestamp: number) => {
  const duration = intervalToDuration({
    start: new Date(currentTime),
    end: new Date(timestamp),
  });

  const daysLeft = duration?.days ?? 0;

  const hasManyDays = daysLeft > 5;

  const format: (keyof Duration)[] = hasManyDays ? ["days"] : ["days", "hours", "minutes"];

  return {
    daysLeft,
    timeLeft: formatDuration(duration, {
      delimiter: ", ",
      format,
      locale: da,
    }),
  };
};

export const Countdown = ({ round }: CountdownProps) => {
  const isMember = useIsMember();
  const [currentTime, setCurrentTime] = useState(Date.now());
  const subscribe = useSubscribe();
  const { data: hasStartedMatch } = useHasStartedFixturesMatch({ roundNumber: round.number, seasonId: round.season_id });
  const { data: hasSubmissionsForAllMatches } = useHasSubmissionsForAllMatches({ roundNumber: round.number, seasonId: round.season_id });

  const timestamp = new Date(round.starts_at).getTime();
  const { daysLeft, timeLeft } = getFormattedTimeLeft(currentTime, timestamp) ?? { timeLeft: "00:00:00", days: 7 };

  const shouldDisplayUrgentCountdown = !hasSubmissionsForAllMatches && daysLeft < 3;

  const handleSubscribe = () => {
    track("FIXTURES_ROUND_STARTED_SUBSCRIPTION_ATTEMPT", {
      round,
    });

    subscribe({
      source: "fixtures",
    });
  };

  useEffect(() => {
    const interval = setInterval(() => {
      setCurrentTime(Date.now());
    }, frequency);

    return () => clearInterval(interval);
  }, [timestamp]);

  if (didRoundEnd(round) || hasStartedMatch || isMember) {
    return null;
  }

  if (didRoundStart(round) && !isMember) {
    return (
      <Message
        status="info"
        title="Runden er lukket for bud"
        iconProps={{ name: "Lock" }}
        buttonProps={{ onPress: handleSubscribe, children: "Lås op" }}
        style={styles.container}
      >
        Men det behøver ikke være for sent! Som medlem kan man gætte helt indtil kampstart ved hver enkelt kamp
      </Message>
    );
  }

  if (didRoundStart(round)) {
    return null;
  }

  return (
    <Message status={shouldDisplayUrgentCountdown ? "error" : "info"} title="Deadline" size="small" style={styles.container}>
      {timeLeft}
    </Message>
  );
};

export const styles = StyleSheet.create({
  container: {
    marginBottom: 0,
  },
});
