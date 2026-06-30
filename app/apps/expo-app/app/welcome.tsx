import { useContent } from "@/api/content";
import { Button } from "@/components/Button";
import { Reveal, RevealText } from "@/components/Reveal";
import { PressableText } from "@/components/text/PressableText";
import { queryClient } from "@/api/client";
import { persistor } from "@/redux/store";
import { core } from "@/theme/color/core";
import { dimension } from "@/theme/dimension";
import { motion } from "@/theme/motion";
import { router } from "expo-router";
import { Image, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { StyleSheet } from "react-native-unistyles";

const textBaseDelay = 1000;
const textStaggerDelay = motion.duration.text.staggerDelay;

function WelcomeScreen() {
  const { bottom } = useSafeAreaInsets();

  /* Prefetch */
  useContent();

  const handlePurgeData = () => {
    queryClient.clear();
    persistor.purge();
  };

  return (
    <View>
      <Image source={require("@/assets/images/welcome.jpg")} resizeMode="cover" style={styles.image} />

      {__DEV__ && (
        <PressableText onPress={handlePurgeData} style={styles.purgeButton}>
          Purge
        </PressableText>
      )}

      <View style={styles.content}>
        <RevealText delay={textBaseDelay} textProps={{ size: 11, variant: "h1", style: { color: core["neutral-100"] } }}>
          {["Danmarks", "hyggeligste", "PL-klubhus"]}
        </RevealText>

        <Reveal style={styles.buttonContainer(bottom)} delay={textBaseDelay + textStaggerDelay * 4} height={dimension.button.height}>
          <Button onPress={() => router.push("/auth")}>Kom indenfor</Button>
        </Reveal>
      </View>
    </View>
  );
}

export default WelcomeScreen;

const styles = StyleSheet.create((theme) => ({
  container: {},
  image: {
    width: "100%",
    height: "100%",

    _web: {
      height: "100vh",
    },
  },
  content: {
    position: "absolute",
    top: 100,
    bottom: theme.spacing.section.paddingHorizontal,
    left: theme.spacing.section.paddingHorizontal,
    right: theme.spacing.section.paddingHorizontal,

    _web: {
      maxWidth: 1600,
      marginHorizontal: "auto",
      marginBottom: 90,
      top: 50,
    },
  },
  buttonContainer: (bottom: number) => ({
    position: "absolute",
    bottom: Math.max(theme.spacing.section.paddingHorizontal, bottom),
    left: theme.spacing.section.paddingHorizontal,
    right: theme.spacing.section.paddingHorizontal,
  }),
  purgeButton: {
    position: "absolute",
    top: theme.spacing.page.top + theme.spacing.page.horizontal,
    right: theme.spacing.page.horizontal,
    color: core["neutral-100"],
  },
}));
