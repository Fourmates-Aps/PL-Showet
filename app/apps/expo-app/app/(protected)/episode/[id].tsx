import { useMemo } from "react";
// eslint-disable-next-line no-restricted-imports -- mirrors the web episode screen, which styles RN primitives directly.
import { ActivityIndicator, Image, Pressable, ScrollView, Text, useWindowDimensions, View } from "react-native";
import { StyleSheet } from "react-native-unistyles";
import { IconArrowLeft, IconPlayerPlayFilled } from "@tabler/icons-react-native";
import { router, useLocalSearchParams } from "expo-router";
import { useContent } from "@/api/content";
import { useMediaPlayer } from "@/components/mediaPlayer/useMediaPlayer";
import { formatTime } from "@/utils/formatTime";
import { Collection, Episode, TimelineContent } from "@/types/Content";
import { antonLineBox } from "@/utils/antonLineBox";
import { episodeImage } from "@/utils/muxImage";

/**
 * Native twin of `episode/[id].web.tsx` — one episode.
 *
 * Same back link, title, description and tag chips. Reachable in the app through
 * a universal link (`plshowet.dk/episode/…`), which is why it still exists here.
 *
 * The one difference is where playback starts. The site hands the episode to its
 * player the moment the page opens, because that player is mounted globally and
 * is visible on every route. The app's sheet lives in the signed-in shell, so on
 * this screen — which sits outside it — an autoplay would give you audio with no
 * visible controls. The explicit "Afspil" button this screen already had is kept
 * for that reason, with the artwork and duration alongside it.
 */

const DARK = "#0E0A16";
const PANEL = "#1C1625";
const GOLD = "#F2C94C";
const GRAY = "#9CA3AF";
const CLOUD = "#FAF9FB";
const BORDER = "rgba(255,255,255,0.08)";

const isCollection = (item: TimelineContent): item is Collection => "episodes" in item;

export default function EpisodeScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { data: rawItems = [], isLoading } = useContent();
  const mediaPlayer = useMediaPlayer();
  const { width } = useWindowDimensions();
  const isDesktop = width >= 900;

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
      <View style={styles.centerPage}>
        <ActivityIndicator color={GOLD} />
      </View>
    );
  }

  if (!episode) {
    return (
      <ScrollView style={styles.page} contentContainerStyle={styles.pageContent}>
        <View style={[styles.inner, isDesktop && styles.innerDesktop]}>
          <BackLink />
          <Text style={styles.notFound}>Afsnittet blev ikke fundet.</Text>
        </View>
      </ScrollView>
    );
  }

  const tags = (episode.tag ?? "")
    .split(/[,/]/)
    .map((t) => t.trim())
    .filter(Boolean);

  const artwork = episodeImage(episode, { time: 0, width: 960 });
  const duration = formatTime(episode.duration);

  return (
    <ScrollView style={styles.page} contentContainerStyle={styles.pageContent} showsVerticalScrollIndicator={false}>
      <View style={[styles.inner, isDesktop && styles.innerDesktop]}>
        <BackLink />

        <Image source={{ uri: artwork }} style={styles.art} resizeMode="cover" />

        {/* Title + description */}
        <Text style={styles.title}>{episode.title}</Text>
        {!!episode.description && <Text style={styles.description}>{episode.description}</Text>}

        <Pressable style={styles.playBtn} onPress={() => mediaPlayer.load(episode)}>
          <IconPlayerPlayFilled size={16} color={DARK} />
          <Text style={styles.playText}>Afspil{duration ? ` · ${duration}` : ""}</Text>
        </Pressable>

        {/* Tags */}
        {tags.length > 0 && (
          <View style={styles.metaRow}>
            <Text style={styles.metaLabel}>TAGS</Text>
            <View style={styles.chips}>
              {tags.map((t) => (
                <View key={t} style={styles.chip}>
                  <Text style={styles.chipText}>{t}</Text>
                </View>
              ))}
            </View>
          </View>
        )}
      </View>
    </ScrollView>
  );
}

const BackLink = () => (
  <Pressable style={styles.back} onPress={() => router.back()}>
    <IconArrowLeft size={18} color={GRAY} />
    <Text style={styles.backText}>Tilbage til Podcasts</Text>
  </Pressable>
);

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: DARK },
  pageContent: { flexGrow: 1, paddingBottom: 80 },
  centerPage: { flex: 1, backgroundColor: DARK, alignItems: "center", justifyContent: "center" },
  inner: { paddingHorizontal: 20, paddingTop: 24 },
  innerDesktop: { paddingHorizontal: 40, paddingTop: 32 },

  back: { flexDirection: "row", alignItems: "center", gap: 8, marginBottom: 22 },
  backText: { fontFamily: "InterSemiBold", fontSize: 14, color: GRAY },

  art: { width: "100%", aspectRatio: 16 / 9, borderRadius: 14, marginBottom: 22, backgroundColor: PANEL },

  title: { fontFamily: "Anton", fontSize: 30, color: CLOUD, lineHeight: 36, ...antonLineBox(30, 36, 14) },
  description: { fontFamily: "Inter", fontSize: 15, color: "rgba(250,249,251,0.7)", lineHeight: 25, marginBottom: 24 },

  playBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    alignSelf: "flex-start",
    backgroundColor: GOLD,
    borderRadius: 12,
    paddingHorizontal: 24,
    paddingVertical: 14,
    marginBottom: 26,
  },
  playText: { fontFamily: "InterSemiBold", fontSize: 14, color: DARK, letterSpacing: 0.3 },

  metaRow: { flexDirection: "row", alignItems: "center", gap: 16, marginBottom: 8, flexWrap: "wrap" },
  metaLabel: { fontFamily: "InterBold", fontSize: 11, letterSpacing: 1.4, color: GRAY, minWidth: 54 },
  chips: { flexDirection: "row", gap: 8, flexWrap: "wrap" },
  chip: { backgroundColor: PANEL, borderWidth: 1, borderColor: BORDER, borderRadius: 8, paddingHorizontal: 12, paddingVertical: 6 },
  chipText: { fontFamily: "InterSemiBold", fontSize: 12, color: "rgba(250,249,251,0.75)" },

  notFound: { fontFamily: "Inter", fontSize: 15, color: GRAY, marginTop: 20 },
});
