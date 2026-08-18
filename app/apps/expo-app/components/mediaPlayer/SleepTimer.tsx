import { useState } from "react";
import { StyleSheet } from "react-native-unistyles";
import { Modal, ModalProps } from "../Modal/Modal";
import { Row } from "../Row";
import { Slider } from "../Slider";
import { Text } from "../text/Text";
import { useMediaPlayer } from "./useMediaPlayer";

interface SleepTimerProps extends ModalProps {}

export const SleepTimer = ({ ref }: SleepTimerProps) => {
  const [value, setValue] = useState(0);
  const { setSleepTimer } = useMediaPlayer();

  const array = Array.from({ length: 120 / 10 + 1 }, (_, i) => i * 10);

  const handlePress = () => {
    setSleepTimer(value);
    if (ref && typeof ref !== "function") {
      ref.current?.dismiss();
    }
  };

  return (
    <Modal ref={ref} title="Sleep Timer" primaryButtonProps={{ children: "Sæt timer", onPress: handlePress }}>
      <Slider step={10} value={value} onValueChange={setValue} minimumValue={0} maximumValue={120} />
      <Row style={styles.steps}>
        {array.map((v) => (
          <Text size={2} key={`step-${v}`} style={styles.step(v === value)}>
            {v}
          </Text>
        ))}
      </Row>
    </Modal>
  );
};

const styles = StyleSheet.create((theme) => ({
  container: {},
  steps: {
    justifyContent: "space-between",
    // paddingHorizontal: theme.dimension.core[75],
    gap: 1,
    marginTop: theme.spacing.core[50],
    marginBottom: theme.spacing.core[150],
  },
  step: (isActive: boolean) => ({
    flex: 1,
    textAlign: "center",
    color: isActive ? theme.color.foreground.primary : theme.color.foreground.secondary,
    fontWeight: isActive ? "600" : "400",
  }),
}));
