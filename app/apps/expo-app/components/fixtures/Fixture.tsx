import { Location, useFixturesMatchIndex, useFixturesSubmission } from "@/api/fixtures";
import { FixturesMatch } from "@/types/Fixtures";
import { didMatchFinish, didMatchStart } from "@/utils/didMatchStart";
import { StyleProp, View, ViewStyle } from "react-native";
import { StyleSheet } from "react-native-unistyles";
import { Info } from "./Info";
import { MatchStats } from "./MatchStats";
import { Team } from "./Team";
import { Time } from "./Time";
import { useUserProfileId } from "@/api/profile";
import { useIsMember } from "@/utils/useUserProfile";
import { GOLD } from "@/components/fixtures/palette";

interface FixtureProps {
  style?: StyleProp<ViewStyle>;
  match: FixturesMatch;
  isOverview?: boolean;
  ref?: (ref: View) => void;
  userId: string | null;
}

export const Fixture = ({ match, isOverview = false, ref, userId }: FixtureProps) => {
  const userProfileId = useUserProfileId();
  const { data: index = 0 } = useFixturesMatchIndex({ match, userId });
  const isMember = useIsMember();
  const isOwnProfile = userId === userProfileId;

  const { data: submission } = useFixturesSubmission({
    roundNumber: match.round_number,
    seasonId: match.season_id,
    userId,
    id: match.id,
  });

  const shouldDisplayPoints = isMember || isOwnProfile;
  const points = shouldDisplayPoints ? match?.points : undefined;

  /* Gold frame = the exact scoreline was predicted (9 points, or 18 on a Match
     of the Week). Compared against the result directly rather than derived from
     the points value, so a change to the scoring table can't quietly light up
     the frame for a partly-correct guess.

     Gated on didMatchFinish: live scores move, and a frame that appears at 1-0
     then vanishes at 1-1 reads as a bug. */
  const isExactScore =
    didMatchFinish(match) &&
    submission != null &&
    match.home_score != null &&
    match.away_score != null &&
    submission.home_score === match.home_score &&
    submission.away_score === match.away_score;

  return (
    <View style={styles.container(isOverview)} ref={ref}>
      <View style={[styles.row(isOverview), isExactScore && styles.exactScore(isOverview)]}>
        <Team location={Location.HOME} match={match} index={index} userId={userId} guess={submission?.home_score} />
        <Team location={Location.AWAY} match={match} index={index} userId={userId} guess={submission?.away_score} />
        {!didMatchStart(match) && <Time timestamp={match.starts_at} />}
      </View>
      {!isOverview && <Info fixture={match} points={points} />}
      {/* Compact overview rows stay a single line — stats only on the full card. */}
      {!isOverview && <MatchStats match={match} />}
    </View>
  );
};

/* Exported so a preview can render the real card styling rather than a
   lookalike — same pattern as LeagueTable. */
export const styles = StyleSheet.create((theme) => ({
  container: (isOverview: boolean) => ({
    alignItems: "center",
    marginBottom: isOverview ? 0 : theme.dimension.fixtures.marginBottom,
    flex: 1,

    _web: {
      flex: "auto",
    },
  }),
  row: (isOverview: boolean) => ({
    flexDirection: "row",
    borderRadius: isOverview ? 0 : theme.dimension.borderRadius.small,
    overflow: "hidden",
    width: "100%",
  }),
  /* Sits on the card itself so it reads as "this whole prediction was right",
     rather than decorating one score. Inset so the border does not fight the
     rounded corners of the row it wraps. */
  exactScore: (isOverview: boolean) => ({
    borderWidth: 2,
    borderColor: GOLD,
    borderRadius: isOverview ? 0 : theme.dimension.borderRadius.small,
  }),
}));
