import { Text } from "@/components/text/Text";
import { isWeb } from "@/utils/isIOS";
import { useDebounce } from "@/utils/useDebounce";
import { View } from "react-native";
import { StyleSheet } from "react-native-unistyles";
import { Row } from "@/components/Row";
import { StatProgressContainer, StatProgressProps } from "./StatProgress";
import { AnimatedNumber } from "@/components/text/AnimatedNumber";

type StatItemProps = {
  value: number;
  label: string;
  loading?: boolean;
  shouldAnimateProgress?: boolean;
  shouldDisplayProgress?: boolean;
};

type AnimatedStatItemProps = Omit<StatItemProps, "value"> & StatProgressProps;

export const StatItem = ({
  label,
  current,
  previous,
  preferLower,
  shouldAnimateProgress = true,
  shouldDisplayProgress,
}: AnimatedStatItemProps) => {
  const debouncedValue = useDebounce(current, 1000);

  return (
    <View style={styles.container}>
      <Row style={styles.row}>
        {(shouldDisplayProgress || previous !== current) && (
          <StatProgressContainer current={current} previous={previous} preferLower={preferLower} animated={shouldAnimateProgress} />
        )}

        {isWeb ? (
          <Text variant="display" size={7}>
            {current}
          </Text>
        ) : (
          <AnimatedNumber
            value={shouldAnimateProgress ? debouncedValue : current}
            variant="display"
            size={7}
            shouldAnimate={shouldAnimateProgress}
          />
        )}
      </Row>

      <Text style={styles.text} variant="bold" size={4} color="tertiary" align="center">
        {label}
      </Text>
    </View>
  );
};

const styles = StyleSheet.create((theme) => ({
  container: {
    // backgroundColor: theme.color.background.elevated,
    flex: 1,
    alignItems: "center",
    paddingHorizontal: theme.dimension.fixtures.paddingHorizontal,
    paddingVertical: theme.spacing.core["75"],
    justifyContent: "space-between",
    gap: theme.spacing.core["50"],
  },
  row: {
    justifyContent: "flex-start",
    alignItems: "center",
  },
  text: {
    flex: 1,
    marginBottom: 0,
  },
  item: {
    width: "50%",
    height: theme.dimension.core["500"],
    alignItems: "center",
    justifyContent: "center",
  },
}));
