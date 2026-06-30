import { ClubName, clubs } from "@/types/club";
import { isWeb } from "@/utils/isIOS";
import { LinearGradient as ExpoLinearGradient, LinearGradientProps } from "expo-linear-gradient";
import { PropsWithChildren, ReactNode } from "react";
import { StyleProp, ViewStyle } from "react-native";
import { withUnistyles } from "react-native-unistyles";
import { Gradient } from "../Gradient";

const LinearGradient = isWeb ? withUnistyles(ExpoLinearGradient) : ExpoLinearGradient;

export interface BackgroundProps extends Pick<LinearGradientProps, "start" | "end"> {
  shortName: ClubName | null;
  isHome?: boolean;
  children?: ReactNode;
  style?: StyleProp<ViewStyle>;
}

export const Background = ({ children, shortName, isHome = true, style, start, end }: PropsWithChildren<BackgroundProps>) => {
  const styles: StyleProp<ViewStyle>[] = [
    {
      flex: 1,
      flexDirection: isHome ? "row" : "row-reverse",
      justifyContent: "space-between",
      alignItems: "center",
    },
    style,
  ];

  if (!shortName || !clubs?.[shortName]) {
    return (
      <Gradient.EmptyFixtures
        style={styles}
        locations={[0, 1]}
        start={start ?? { x: isHome ? 0 : 1, y: 0 }}
        end={end ?? { x: isHome ? 1 : 0, y: 0 }}
      >
        {children}
      </Gradient.EmptyFixtures>
    );
  }

  return (
    <LinearGradient
      /** Inline for web support */
      style={styles}
      colors={clubs[shortName].colors.background}
      locations={clubs[shortName].colors.stops}
      start={start ?? { x: isHome ? 0 : 1, y: 0 }}
      end={end ?? { x: isHome ? 1 : 0, y: 0 }}
    >
      {children}
    </LinearGradient>
  );
};
