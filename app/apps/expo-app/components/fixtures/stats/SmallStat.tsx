import { Text } from "@/components/text/Text";
import { View } from "react-native";
import { StyleSheet } from "react-native-unistyles";

type SmallStatItemProps = {
  value: string;
  label: string[];
  loading?: boolean;
};

export const SmallStatItem = ({ label, value }: SmallStatItemProps) => {
  return (
    <View style={styles.container}>
      <Text variant="display" size={5}>
        {value}
      </Text>

      <Text style={styles.text} variant="bold" size={4} color="tertiary" align="center">
        {label.join("\n")}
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
  // number: {
  //   fontSize: {
  //     default: theme.font.size[7],
  //     xxs: theme.font.size[8],
  //     xs: theme.font.size[9],
  //   } as unknown as number,
  //   lineHeight: {
  //     default: theme.font.size[7] * theme.font.lineHeight.heading,
  //     xxs: theme.font.size[8] * theme.font.lineHeight.heading,
  //     xs: theme.font.size[9] * theme.font.lineHeight.heading,
  //   } as unknown as number,
  // },
}));
