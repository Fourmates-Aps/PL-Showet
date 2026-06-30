import { View } from "react-native";
import { StyleSheet } from "react-native-unistyles";
import { Icon } from "../icon/Icon";
import { Text } from "../text/Text";
import { useCastDevice } from "./ChromecastClient";

export const CastingOverlay = () => {
  const castDevice = useCastDevice();

  const deviceName = castDevice?.friendlyName ?? "enhed";

  return (
    <View style={styles.container}>
      <Icon name="Cast" size="xl" strokeWidth={2} />
      <Text align="center" variant="bold">
        Caster til {deviceName}
      </Text>
    </View>
  );
};

const styles = StyleSheet.create((theme) => ({
  container: {
    ...StyleSheet.absoluteFillObject,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: `${theme.color.background.mediaPlayer}dd`,
  },
}));
