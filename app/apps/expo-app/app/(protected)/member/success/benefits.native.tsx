// eslint-disable-next-line no-restricted-imports -- matches the site's screens, which style RN primitives directly.
import { Pressable, Text, useWindowDimensions, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { StyleSheet } from "react-native-unistyles";
import { router } from "expo-router";
import Video, { ResizeMode } from "react-native-video";
import { antonLineBox } from "@/utils/antonLineBox";

/**
 * Native twin of `member/success/benefits.tsx` — the benefits video a new member
 * sees after the celebration screen.
 *
 * The route file is shared with the website's build, so this sits beside it. The
 * video source, its playback flags, the `onEnd` hand-off and the triple
 * `dismissAll` back to the app are all unchanged; only the ground, the heading
 * and the button follow the site's design now.
 */

const DARK = "#0E0A16";
const GOLD = "#F2C94C";
const GRAY = "#9CA3AF";
const CLOUD = "#FAF9FB";

const VIDEO_URI = "https://stream.mux.com/VMSuE7dqhNChQabPv202Q501LYo012202O4NWheJaRvSUC4.m3u8";

export default function WelcomeMember() {
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();

  const handleNext = () => {
    router.dismissAll();
    router.dismissAll();
    router.dismissAll();
  };

  return (
    <View style={[styles.page, { paddingTop: insets.top + 24, paddingBottom: insets.bottom + 20 }]}>
      <View style={styles.inner}>
        <Text style={styles.eyebrow}>DINE FORDELE</Text>
        <Text style={styles.title}>Sådan får du mest ud af medlemskabet</Text>

        <Video
          source={{ uri: VIDEO_URI }}
          debug={{ enable: __DEV__, thread: __DEV__ }}
          resizeMode={ResizeMode.COVER}
          playWhenInactive={false}
          playInBackground={false}
          enterPictureInPictureOnLeave={false}
          preventsDisplaySleepDuringVideoPlayback={false}
          ignoreSilentSwitch="ignore"
          showNotificationControls={false}
          style={[styles.video, { width: width - 40 }]}
          onEnd={handleNext}
        />
      </View>

      <Pressable style={styles.cta} onPress={handleNext}>
        <Text style={styles.ctaText}>Fortsæt</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: DARK, paddingHorizontal: 20, justifyContent: "space-between" },
  inner: { flex: 1, justifyContent: "center", alignItems: "center", gap: 20 },
  eyebrow: { fontFamily: "InterSemiBold", fontSize: 11, letterSpacing: 1.8, color: GOLD },
  title: { fontFamily: "Anton", fontSize: 24, lineHeight: 30, ...antonLineBox(24, 30), color: CLOUD, textAlign: "center", maxWidth: 340 },
  video: {
    aspectRatio: 16 / 10,
    borderRadius: 16,
    overflow: "hidden",
    backgroundColor: "#12001a",
  },
  cta: {
    backgroundColor: GOLD,
    borderRadius: 12,
    paddingVertical: 16,
    alignItems: "center",
  },
  ctaText: { fontFamily: "InterSemiBold", fontSize: 14, color: DARK, letterSpacing: 0.3 },
  muted: { color: GRAY },
});
