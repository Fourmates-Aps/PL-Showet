import { useState } from "react";
// eslint-disable-next-line no-restricted-imports -- small self-contained modal; styles RN primitives directly.
import { ActivityIndicator, Modal, Pressable, Text, View } from "react-native";
import Video from "react-native-video";
import { StyleSheet } from "react-native-unistyles";

// The clip is BUNDLED (require), so native plays it straight from local storage —
// no network, nothing to buffer. That is the strongest possible "poor network"
// optimization: on device there is no download at all.
const SRC = require("@/assets/images/hairplant/om-hairplant/om-hairplant.mp4");

const GOLD = "#DADC9D";
const DARK = "#0A0710";

export function OmVideo({ visible, onClose, onBook }: { visible: boolean; onClose: () => void; onBook?: () => void }) {
  const [loading, setLoading] = useState(true);

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose} supportedOrientations={["portrait"]}>
      <View style={styles.backdrop}>
        <Pressable style={StyleSheet.absoluteFillObject} onPress={onClose} accessibilityRole="button" accessibilityLabel="Luk" />
        <View style={styles.frame}>
          <View style={styles.videoBox}>
            {visible && (
              <Video
                source={SRC}
                style={StyleSheet.absoluteFillObject}
                resizeMode="contain"
                controls
                paused={!visible}
                onLoad={() => setLoading(false)}
                onReadyForDisplay={() => setLoading(false)}
              />
            )}
            {loading && <ActivityIndicator style={styles.spinner} color={GOLD} />}
            <Pressable style={styles.close} onPress={onClose} accessibilityRole="button" accessibilityLabel="Luk">
              <Text style={styles.closeText}>✕</Text>
            </Pressable>
          </View>
          {onBook && (
            <Pressable style={styles.cta} onPress={onBook} accessibilityRole="button" accessibilityLabel="Book en tid">
              <Text style={styles.ctaTitle}>BOOK EN TID I DAG</Text>
              <Text style={styles.ctaSub}>Gratis & uforpligtende snak med Team Hairplant</Text>
            </Pressable>
          )}
        </View>
      </View>
    </Modal>
  );
}

const TEAL = "#1E3233";

const styles = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: "rgba(5,8,9,0.92)", alignItems: "center", justifyContent: "center", padding: 16 },
  // Branded frame: olive border + teal ground, holds the video and the booking CTA.
  frame: {
    width: "100%",
    maxWidth: 420,
    maxHeight: "94%",
    borderRadius: 20,
    overflow: "hidden",
    backgroundColor: TEAL,
    borderWidth: 2,
    borderColor: GOLD,
  },
  videoBox: { width: "100%", aspectRatio: 9 / 16, backgroundColor: DARK },
  spinner: { position: "absolute", top: "50%", left: "50%", marginTop: -12, marginLeft: -12 },
  close: {
    position: "absolute",
    top: 10,
    right: 10,
    width: 34,
    height: 34,
    borderRadius: 999,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "rgba(0,0,0,0.55)",
    zIndex: 5,
  },
  closeText: { fontFamily: "InterSemiBold", fontSize: 16, color: "#fff" },
  cta: { alignItems: "center", gap: 2, margin: 12, paddingVertical: 12, paddingHorizontal: 14, borderRadius: 12, backgroundColor: GOLD },
  ctaTitle: { fontFamily: "Anton", fontSize: 16, letterSpacing: 0.4, color: TEAL, textTransform: "uppercase" },
  ctaSub: { fontFamily: "InterSemiBold", fontSize: 11.5, color: TEAL, opacity: 0.85, textAlign: "center" },
});
