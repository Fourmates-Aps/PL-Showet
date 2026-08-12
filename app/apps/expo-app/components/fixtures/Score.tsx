import { Text } from "@/components/text/Text";
import { TextStyle } from "react-native";
import { StyleSheet } from "react-native-unistyles";
import { ScoreBackground } from "./ScoreBackground";
import { Location } from "@/api/fixtures";
import { FixturesMatch } from "@/types/Fixtures";
import { didMatchStart } from "@/utils/didMatchStart";
import { resolveClubCode } from "@/types/club";

interface ScoreProps {
  style?: TextStyle;
  match: FixturesMatch;
  location: Location;
}

export const Score = ({ style, match, location }: ScoreProps) => {
  const isHome = location === Location.HOME;
  const shortName = resolveClubCode(match[location]);
  const score = match[location === Location.HOME ? "home_score" : "away_score"];
  const align = isHome ? "right" : "left";

  return (
    <>
      <ScoreBackground shortName={shortName} location={location} />
      {score !== undefined && didMatchStart(match) && (
        <Text variant="fixture" style={[style, styles.text, { [align]: -3 }]} align={align}>
          {score}
        </Text>
      )}
    </>
  );
};

const styles = StyleSheet.create((theme) => ({
  text: {
    position: "absolute",
    width: theme.dimension.fixtures.scoreWidth,
  },
}));
