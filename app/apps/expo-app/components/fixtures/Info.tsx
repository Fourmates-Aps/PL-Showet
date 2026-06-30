import { core } from "@/theme/color/core";
import { FixturesMatch } from "@/types/Fixtures";
import { didMatchFinish, didMatchStart } from "@/utils/didMatchStart";
import { StyleSheet } from "react-native-unistyles";
import { Label } from "../Label";
import { Row } from "../Row";
import { Text } from "../text/Text";
import { StyleProp, ViewStyle } from "react-native";

interface InfoProps {
  fixture: FixturesMatch;
  points?: number;
}

export const Info = ({ fixture, points }: InfoProps) => {
  const didStart = didMatchStart(fixture);
  const didFinish = didMatchFinish(fixture);

  const isMOTW = fixture.motw;
  const isLive = didStart && !didFinish;
  const pointsText = points ? `+${points} point` : "0 point";

  if (!didStart && !isMOTW) {
    return null;
  }

  return (
    <InfoContainer>
      {isMOTW && <Label variant="motw" />}
      {isLive && <Label variant="live" />}
      {didFinish && <Label variant="ft" />}

      {didStart && (
        <Text variant="black" style={styles.points}>
          {pointsText}
        </Text>
      )}
    </InfoContainer>
  );
};

export const InfoContainer = ({ children, style }: { children?: React.ReactNode; style?: StyleProp<ViewStyle> }) => {
  return <Row style={[styles.info, style]}>{children}</Row>;
};

const styles = StyleSheet.create((theme) => ({
  info: {
    backgroundColor: core["neutral-200"],
    alignItems: "center",
    paddingHorizontal: 6,
    paddingVertical: theme.spacing.core[25],
    justifyContent: "center",
    borderBottomLeftRadius: theme.dimension.borderRadius.small,
    borderBottomRightRadius: theme.dimension.borderRadius.small,
    gap: theme.spacing.core[50],
  },
  timeContainer: {
    ...StyleSheet.absoluteFillObject,
    justifyContent: "center",
    flexDirection: "row",
    alignItems: "center",
  },
  time: {
    backgroundColor: `${core["neutral-100"]}66`,
    paddingHorizontal: theme.spacing.core[100],
    paddingVertical: theme.spacing.core[25],
    borderRadius: theme.dimension.borderRadius.medium,
    flex: 0,
    overflow: "hidden",
  },
  pressable: {
    flex: 1,
    height: theme.dimension.fixtures.height,
  },
  points: {
    color: core["purple-700"],
  },
}));
