// Branded loading spinner: the PL Showet crowned-lion crest sitting still inside
// a champagne-gold arc that sweeps around it, with a soft gold glow. Replaces the
// generic ActivityIndicator on premium surfaces so even the loading state feels
// on-brand. Uses RN Animated (rotation) so it runs on web and native alike.
import { useEffect, useRef } from "react";
// eslint-disable-next-line no-restricted-imports -- small presentational loader; themed Text isn't needed for the optional caption.
import { Animated, Easing, Image, Text, View } from "react-native";
import { StyleSheet } from "react-native-unistyles";

const GOLD = "#D9B64E";
const GOLD_SOFT = "rgba(217,182,78,0.18)";

export const BrandedLoader = ({ size = 76, label }: { size?: number; label?: string }) => {
  const spin = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const loop = Animated.loop(
      Animated.timing(spin, {
        toValue: 1,
        duration: 1100,
        easing: Easing.linear,
        useNativeDriver: true,
      }),
    );
    loop.start();
    return () => loop.stop();
  }, [spin]);

  const rotate = spin.interpolate({ inputRange: [0, 1], outputRange: ["0deg", "360deg"] });
  const logo = Math.round(size * 0.56);

  return (
    <View style={styles.wrap}>
      <View style={{ width: size, height: size, alignItems: "center", justifyContent: "center" }}>
        <Animated.View
          style={[
            styles.ring,
            {
              width: size,
              height: size,
              borderRadius: size / 2,
              borderWidth: Math.max(3, Math.round(size * 0.045)),
              transform: [{ rotate }],
            },
          ]}
        />
        <Image source={{ uri: "/images/pllogo.png" }} style={{ width: logo, height: logo }} resizeMode="contain" />
      </View>
      {!!label && <Text style={styles.label}>{label}</Text>}
    </View>
  );
};

const styles = StyleSheet.create({
  wrap: {
    alignItems: "center",
    justifyContent: "center",
    gap: 16,
  },
  ring: {
    position: "absolute",
    borderColor: GOLD_SOFT,
    borderTopColor: GOLD,
    borderRightColor: GOLD,
    _web: { boxShadow: "0 0 24px rgba(217,182,78,0.25)" as any },
  },
  label: {
    fontFamily: "InterSemiBold",
    fontSize: 12,
    letterSpacing: 1.5,
    color: GOLD,
    textTransform: "uppercase",
  },
});
