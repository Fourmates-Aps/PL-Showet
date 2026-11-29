// eslint-disable-next-line no-restricted-imports -- mirrors the signed-in player, which styles RN primitives directly.
import { ActivityIndicator, Pressable, Text, View } from "react-native";
import { StyleSheet } from "react-native-unistyles";
import { router, useLocalSearchParams } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { IconX } from "@tabler/icons-react-native";
import { usePublicEpisodes } from "@/api/content";
import { PlayerBackdrop } from "@/components/mediaPlayer/PlayerBackdrop";
import { PodcastAudioPlayer } from "@/components/podcast/PodcastAudioPlayer";
import { Episode } from "@/types/Content";

/**
 * The public player — a real screen, not a modal, for signed-out visitors.
 *
 * It mirrors the signed-in player's anatomy: the same radial ground, the same
 * "AFSPILLER NU" bar with a gold close, and the same artwork disc, title and
 * transport underneath (`PodcastAudioPlayer` renders those, sharing
 * `ArtworkDisc` and `Controls`' layout with the members' player).
 *
 * What is deliberately absent is what a signed-out visitor cannot have, not a
 * different design: no Chromecast, no "Åbn i app" (that hands over a private
 * member feed), and no signed playback. Premium episodes resolve to their public
 * 30-second preview clip through `resolvePlayback`, exactly as before.
 *
 * A video episode renders `VideoPlayer` in `embedded` mode — the same component
 * the modal used, minus its own wrapper, so the 30-second preview cap that keeps
 * premium video away from signed-out visitors is the identical code path.
 *
 * `[id].web.tsx` redirects, so plshowet.dk gains no page: the site has its own
 * public player on `/oplev-podcasts`.
 */
export default function PublicPlayerScreen() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const insets = useSafeAreaInsets();
  const { data, isLoading } = usePublicEpisodes();

  const episode: Episode | undefined = data?.find((e) => String(e.id) === String(id));

  const close = () => {
    if (router.canGoBack()) router.back();
    else router.replace("/oplev-podcasts");
  };

  return (
    <View style={styles.page}>
      <PlayerBackdrop />

      <View style={[styles.topBar, { paddingTop: insets.top + 14 }]}>
        <Text style={styles.nowPlaying}>AFSPILLER NU</Text>

        {/* No minimise chevron here. The signed-in player's collapses the sheet
            to the dock and keeps playing; a public route has no dock, so the
            button could only repeat what the cross does — two controls that look
            different and behave identically. Giving it real behaviour needs a
            persistent player across the public routes. */}
        <Pressable style={styles.close} onPress={close} accessibilityRole="button" accessibilityLabel="Luk afspiller">
          <IconX size={18} color="#0E0A16" />
        </Pressable>
      </View>

      <View style={[styles.body, { paddingBottom: insets.bottom + 8 }]}>
        {isLoading && !episode && <ActivityIndicator color="#F2C94C" />}

        {!isLoading && !episode && <Text style={styles.missing}>Afsnittet kunne ikke findes.</Text>}

        {/* One player for audio AND video, so both get the signed-in player's
            layout: picture or disc in the stage, then title, scrubber and
            transport at the foot of the screen. Using a separate video
            component here is what produced a small card with its own controls
            overlaid inside the frame. `onUpgrade` is a no-op — IAP is off. */}
        {!!episode && <PodcastAudioPlayer key={`ep-${episode.id}`} episode={episode} entitled={false} onUpgrade={() => {}} />}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  page: {
    flex: 1,
    backgroundColor: "#0E0A16",
  },
  topBar: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 20,
    paddingBottom: 8,
  },
  nowPlaying: {
    fontFamily: "InterBold",
    fontSize: 11,
    letterSpacing: 1.6,
    color: "rgba(250,249,251,0.55)",
  },
  /* The signed-in player.s gold circle. */
  close: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: "#F2C94C",
    alignItems: "center",
    justifyContent: "center",
  },
  /* No centring: the player fills this and distributes its own children, the
     way the signed-in player does. Centring here is what stacked the disc,
     title, scrubber and transport as one block in the middle. */
  body: {
    flex: 1,
  },
  missing: {
    fontFamily: "Inter",
    fontSize: 14,
    color: "rgba(250,249,251,0.6)",
  },
  fallbackNote: {
    fontFamily: "Inter",
    fontSize: 13,
    lineHeight: 19,
    color: "#FBBF24",
    textAlign: "center",
    marginBottom: 12,
  },
});
