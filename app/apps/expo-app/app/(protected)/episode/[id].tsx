import { useMemo } from "react";
import { ActivityIndicator, Image, Pressable, View } from "react-native";
import { StyleSheet } from "react-native-unistyles";
import { IconPlayerPlayFilled } from "@tabler/icons-react-native";
import { useLocalSearchParams } from "expo-router";
import { Content } from "@/components/Content";
import { Screen } from "@/components/Screen";
import { Text } from "@/components/text/Text";
import { useContent } from "@/api/content";
import { useMediaPlayer } from "@/components/mediaPlayer/useMediaPlayer";
import { Collection, Episode, TimelineContent } from "@/types/Content";

const GOLD = "#D0AE55";

const isCollection = (item: TimelineContent): item is Collection => "episodes" in item;

// Native has no dedicated episode page (playback lives in the bottom-sheet
// player). This lightweight screen shows the episode and plays it on tap.
export default function EpisodeScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { data: rawItems = [], isLoading } = useContent();
  const mediaPlayer = useMediaPlayer();

  const episode = useMemo<Episode | null>(() => {
    const target = Number(id);
    for (const item of rawItems) {
      if (isCollection(item)) {
        const found = item.episodes.find((e) => e.id === target);
        if (found) return found;
      } else if ("playback_id" in item && item.id === target) {
        return item as Episode;
      }
    }
    return null;
  }, [rawItems, id]);

  if (isLoading) {
    return (
      <Screen variant="bare">
        <View style={styles.center}>
          <ActivityIndicator color={GOLD} />
        </View>
      </Screen>
    );
  }

  if (!episode) {
    return (
      <Screen variant="bare">
        <Content>
          <Text variant="body">Afsnittet blev ikke fundet.</Text>
        </Content>
      </Screen>
    );
  }

  const artwork = episode.image ?? `https://image.mux.com/${episode.playback_id}/thumbnail.png`;

  return (
    <Screen variant="bare">
      <Content>
        <Image source={{ uri: artwork }} style={styles.art} resizeMode="cover" />
        <Text variant="h2">{episode.title}</Text>
        {!!episode.description && (
          <Text variant="body" color="secondary">
            {episode.description}
          </Text>
        )}
        <Pressable style={styles.playBtn} onPress={() => mediaPlayer.load(episode)}>
          <IconPlayerPlayFilled size={18} color="#0E0A16" />
          <Text variant="body" style={styles.playText}>
            Afspil
          </Text>
        </Pressable>
      </Content>
    </Screen>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, alignItems: "center", justifyContent: "center" },
  art: { width: "100%", aspectRatio: 16 / 9, borderRadius: 12, marginBottom: 16, backgroundColor: "#1a1020" },
  playBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    alignSelf: "flex-start",
    backgroundColor: GOLD,
    borderRadius: 24,
    paddingHorizontal: 22,
    paddingVertical: 12,
    marginTop: 20,
  },
  playText: { color: "#0E0A16", fontWeight: "700" },
});
