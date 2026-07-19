import { StyleProp, View, ViewStyle } from "react-native";
import { Device } from "react-native-google-cast";
import { StyleSheet } from "react-native-unistyles";
import { Icon } from "../icon/Icon";
import { Link } from "../Link";
import { Modal, ModalProps } from "../modal/Modal";
import { Pressable } from "../Pressable";
import { SettingsItem, SettingsItemProps } from "../settings/SettingsItem";
import { SettingsItemContainer } from "../settings/SettingsItemContainer";
import { useMediaPlayer } from "./useMediaPlayer";
import { useRef } from "react";
import { BottomSheetModal } from "@gorhom/bottom-sheet";

interface ChromecastProps {
  style?: StyleProp<ViewStyle>;
}

export const Chromecast = ({ style }: ChromecastProps) => {
  const modalRef = useRef<BottomSheetModal>(null);
  const { Chromecast, isOpen } = useMediaPlayer();
  const { stopCasting, startCasting, connectingDeviceId, isCasting, isConnecting, hasDevices, device, devices } = Chromecast;

  const handlePressIcon = async () => {
    if (!isOpen) return;

    modalRef?.current?.present();
    return;
  };

  const stopCastingButtonProps: ModalProps["primaryButtonProps"] = {
    children: "Stop casting",
    variant: "tertiary",
    onPress: stopCasting,
    iconProps: {
      name: "X",
      hidden: true,
    },
  };

  const handleDevicePress = ({ deviceId }: Device) => {
    if (device?.deviceId === deviceId) {
      stopCasting();
    }

    startCasting(deviceId);
  };

  const getIconState = ({ deviceId }: Device): SettingsItemProps["icon"] | undefined => {
    if (isConnecting && connectingDeviceId === deviceId) return "Loading";
    if (isCasting && device?.deviceId === deviceId) return "Check";
  };

  return (
    <>
      <Pressable style={style} onPress={handlePressIcon}>
        <Icon name="Cast" size="xs" strokeWidth={2} color="primary" />
      </Pressable>

      <Modal
        ref={modalRef}
        title={hasDevices ? "Cast til" : "Ingen enheder fundet"}
        primaryButtonProps={isCasting ? stopCastingButtonProps : undefined}
        scrollable
      >
        {hasDevices ? (
          <SettingsItemContainer>
            {devices.map((device) => (
              <SettingsItem key={device.deviceId} onPress={() => handleDevicePress(device)} icon={getIconState(device)}>
                {device.friendlyName}
              </SettingsItem>
            ))}
          </SettingsItemContainer>
        ) : (
          <View style={styles.emptyContainer}>
            <Link align="center" href="https://support.google.com/chromecast/answer/10109908?hl=da">
              Har du problemer med Chromecast? Få hjælp
            </Link>
          </View>
        )}
      </Modal>
    </>
  );
};

const styles = StyleSheet.create((theme) => ({
  emptyContainer: {
    marginBottom: theme.spacing.core[100],
    gap: theme.spacing.core[200],
  },
}));
