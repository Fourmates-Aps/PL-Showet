import { Location, useFixturesMatchIndex, useFixturesSubmission } from "@/api/fixtures";
import { FixturesMatch } from "@/types/Fixtures";
import { didMatchStart } from "@/utils/didMatchStart";
import { StyleProp, View, ViewStyle } from "react-native";
import { StyleSheet } from "react-native-unistyles";
import { Info } from "./Info";
import { Team } from "./Team";
import { Time } from "./Time";
import { useUserProfileId } from "@/api/profile";
import { useIsMember } from "@/utils/useUserProfile";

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

  return (
    <View style={styles.container(isOverview)} ref={ref}>
      <View style={styles.row(isOverview)}>
        <Team location={Location.HOME} match={match} index={index} userId={userId} guess={submission?.home_score} />
        <Team location={Location.AWAY} match={match} index={index} userId={userId} guess={submission?.away_score} />
        {!didMatchStart(match) && <Time timestamp={match.starts_at} />}
      </View>
      {!isOverview && <Info fixture={match} points={points} />}
    </View>
  );
};

const styles = StyleSheet.create((theme) => ({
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
}));
