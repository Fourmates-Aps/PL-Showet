import { PropsWithChildren } from "react";
import { Platform } from "react-native";
import { FullWindowOverlay } from "react-native-screens";

export const Container = (props: PropsWithChildren) =>
  Platform.OS === "ios" ? (
    <FullWindowOverlay>
      <>{props.children}</>
    </FullWindowOverlay>
  ) : (
    <>{props.children}</>
  );
