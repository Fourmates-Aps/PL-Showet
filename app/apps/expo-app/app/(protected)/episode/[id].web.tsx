import { useMemo } from "react";
// eslint-disable-next-line no-restricted-imports -- matches sibling web screens (podcasts.web.tsx) which use RN Text directly.
import { ActivityIndicator, Image, Pressable, ScrollView, Text, useWindowDimensions, View } from "react-native";
import { StyleSheet } from "react-native-unistyles";
import { IconArrowLeft, IconPlayerPlayFilled } from "@tabler/icons-react-native";
import { Link, useLocalSearchParams } from "expo-router";
import { useContent } from "@/api/content";
import { hasVideo } from "@/components/mediaPlayer/videoOverlay/videoOverlay";
import { VideoPlayer } from "@/components/landing/VideoPlayer";
import { Collection, Episode, TimelineContent } from "@/types/Content";
import { useIsMember } from "@/utils/useUserProfile";
import { useMediaPlayer } from "@/components/mediaPlayer/useMediaPlayer";

const DARK = "#0E0A16";
const PANEL = "#1C1625";
const GOLD = "#F2C94C";
const GRAY = "#9CA3AF";
const CLOUD = "#FAF9FB";
const BORDER = "rgba(255,255,255,0.08)";

const isCollection = (item: TimelineContent): item is Collection => "episodes" in item;

export default function EpisodePage() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { data: rawItems = [], isLoading } = useContent();
  const isMember = useIsMember();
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

  const isVideo = hasVideo(episode);
  const tags = (episode.tag ?? "")
    .split(/[,/]/)
    .map((t) => t.trim())
    .filter(Boolean);

  return (
    <ScrollView style={styles.page} contentContainerStyle={styles.pageContent}>
      <View style={[styles.inner, isDesktop && styles.innerDesktop]}>
        <BackLink />

        {/* Player */}
        <View style={styles.playerWrap}>
          {isVideo ? (
            <VideoPlayer episode={episode} inline entitled={isMember} onClose={() => {}} />
          ) : (
            // Audio plays in the persistent global player (opens maximized, then
            // minimizes to the bottom bar that follows you across the site).
            <PodcastHero episode={episode} onPlay={() => mediaPlayer.load(episode, { expand: true })} />
          )}
        </View>

        {/* Title + description */}
        <Text style={styles.title}>{episode.title}</Text>
        {!!episode.description && <Text style={styles.description}>{episode.description}</Text>}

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

// Episode-page audio affordance: artwork + a gold play button that hands the
// episode to the persistent global player (opens the maximized "Afspiller nu"
// view; minimizing drops it to the bottom bar that follows you across the site).
const PodcastHero = ({ episode, onPlay }: { episode: Episode; onPlay: () => void }) => {
  const artwork = episode.image ?? `https://image.mux.com/${episode.playback_id}/thumbnail.jpg`;
  return (
    <View style={styles.hero}>
      <Image source={{ uri: artwork }} style={styles.heroArt} resizeMode="cover" />
      <Pressable style={styles.heroPlay} onPress={onPlay} accessibilityRole="button" accessibilityLabel="Afspil afsnit">
        <IconPlayerPlayFilled size={20} color="#130019" />
        <Text style={styles.heroPlayText}>Afspil afsnit</Text>
      </Pressable>
    </View>
  );
};

const BackLink = () => (
  <Link href="/podcasts" asChild>
    <Pressable style={styles.back}>
      <IconArrowLeft size={18} color={GRAY} />
      <Text style={styles.backText}>Tilbage til Podcasts</Text>
    </Pressable>
  </Link>
);

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: DARK },
  pageContent: { flexGrow: 1, paddingBottom: 80 },
  centerPage: { flex: 1, backgroundColor: DARK, alignItems: "center", justifyContent: "center" },
  inner: { paddingHorizontal: 20, paddingTop: 24 },
  innerDesktop: {
    _web: { maxWidth: 820, marginHorizontal: "auto" as any, width: "100%", paddingHorizontal: 40, paddingTop: 32 },
  },

  back: { flexDirection: "row", alignItems: "center", gap: 8, marginBottom: 22, _web: { cursor: "pointer" as any } },
  backText: { fontFamily: "InterSemiBold", fontSize: 14, color: GRAY },

  playerWrap: { marginBottom: 28 },

  hero: { alignItems: "center", gap: 22, paddingVertical: 12 },
  heroArt: { width: 200, height: 200, borderRadius: 100, borderWidth: 4, borderColor: GOLD, backgroundColor: "#1a1020" },
  heroPlay: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    backgroundColor: GOLD,
    borderRadius: 999,
    paddingVertical: 14,
    paddingHorizontal: 26,
    _web: { cursor: "pointer" as any },
  },
  heroPlayText: { fontFamily: "InterSemiBold", fontSize: 14, color: "#130019", letterSpacing: 0.3 },

  title: { fontFamily: "Anton", fontSize: 30, color: CLOUD, marginBottom: 14, lineHeight: 36 },
  description: { fontFamily: "Inter", fontSize: 15, color: "rgba(250,249,251,0.7)", lineHeight: 25, marginBottom: 24 },

  metaRow: { flexDirection: "row", alignItems: "center", gap: 16, marginBottom: 8, flexWrap: "wrap" },
  metaLabel: { fontFamily: "InterBold", fontSize: 11, letterSpacing: 1.4, color: GRAY, minWidth: 54 },
  chips: { flexDirection: "row", gap: 8, flexWrap: "wrap" },
  chip: { backgroundColor: PANEL, borderWidth: 1, borderColor: BORDER, borderRadius: 8, paddingHorizontal: 12, paddingVertical: 6 },
  chipText: { fontFamily: "InterSemiBold", fontSize: 12, color: "rgba(250,249,251,0.75)" },

  notFound: { fontFamily: "Inter", fontSize: 15, color: GRAY, marginTop: 20 },
});
