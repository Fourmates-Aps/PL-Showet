import { useMemo } from "react";
// eslint-disable-next-line no-restricted-imports -- matches sibling web screens (podcasts.web.tsx) which use RN Text directly.
import { ActivityIndicator, Pressable, ScrollView, Text, useWindowDimensions, View } from "react-native";
import { StyleSheet } from "react-native-unistyles";
import { IconArrowLeft, IconBrandApple, IconBrandSpotify, IconDownload, IconRss } from "@tabler/icons-react-native";
import { Link, router, useLocalSearchParams } from "expo-router";
import { useContent } from "@/api/content";
import { hasVideo } from "@/components/mediaPlayer/videoOverlay/videoOverlay";
import { PodcastAudioPlayer } from "@/components/podcast/PodcastAudioPlayer";
import { VideoPlayer } from "@/components/landing/VideoPlayer";
import { Collection, Episode, TimelineContent } from "@/types/Content";
import { useIsMember } from "@/utils/useUserProfile";
import { useSubscribe } from "@/services/subscription/useSubscribe";

const DARK = "#0E0A16";
const PANEL = "#1C1625";
const GOLD = "#F2C94C";
const GRAY = "#9CA3AF";
const CLOUD = "#FAF9FB";
const BORDER = "rgba(255,255,255,0.08)";

// Show-wide "listen on your app" links. Fill with PL Showet's real URLs.
const SHOW_LINKS = {
  apple: "https://podcasts.apple.com/", // TODO: PL Showet Apple Podcasts show URL
  spotify: "https://open.spotify.com/", // TODO: PL Showet Spotify show URL
  rss: "", // TODO: PL Showet RSS feed URL
};

const isCollection = (item: TimelineContent): item is Collection => "episodes" in item;

const openUrl = (url: string) => {
  if (url && typeof window !== "undefined") window.open(url, "_blank", "noopener,noreferrer");
};

export default function EpisodePage() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { data: rawItems = [], isLoading } = useContent();
  const isMember = useIsMember();
  const subscribe = useSubscribe();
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
  const canDownload = !episode.premium; // premium audio is token-gated — download deferred.
  const downloadUrl = `https://stream.mux.com/${episode.playback_id}/audio.m4a`;

  return (
    <ScrollView style={styles.page} contentContainerStyle={styles.pageContent}>
      <View style={[styles.inner, isDesktop && styles.innerDesktop]}>
        <BackLink />

        {/* Player */}
        <View style={styles.playerWrap}>
          {isVideo ? (
            <VideoPlayer episode={episode} inline entitled={isMember} onClose={() => {}} />
          ) : (
            <PodcastAudioPlayer episode={episode} entitled={isMember} onUpgrade={() => subscribe({ source: "episode_page" })} />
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

        <View style={styles.divider} />

        {/* Listen on your app */}
        <Text style={styles.sectionLabel}>LYT PÅ DIN FORETRUKNE APP</Text>
        <View style={styles.appRow}>
          <Pressable style={styles.appBtn} onPress={() => openUrl(SHOW_LINKS.apple)}>
            <IconBrandApple size={18} color={CLOUD} />
            <Text style={styles.appBtnText}>Apple Podcasts</Text>
          </Pressable>
          <Pressable style={styles.appBtn} onPress={() => openUrl(SHOW_LINKS.spotify)}>
            <IconBrandSpotify size={18} color={CLOUD} />
            <Text style={styles.appBtnText}>Spotify</Text>
          </Pressable>
          {!!SHOW_LINKS.rss && (
            <Pressable style={styles.appBtn} onPress={() => openUrl(SHOW_LINKS.rss)}>
              <IconRss size={18} color={CLOUD} />
              <Text style={styles.appBtnText}>Kopier RSS Link</Text>
            </Pressable>
          )}
        </View>

        {/* Downloads */}
        {canDownload && (
          <>
            <Text style={[styles.sectionLabel, styles.sectionLabelSpaced]}>DOWNLOADS</Text>
            <Pressable style={styles.downloadBtn} onPress={() => openUrl(downloadUrl)}>
              <IconDownload size={18} color={DARK} />
              <Text style={styles.downloadText}>Download Lyd</Text>
            </Pressable>
          </>
        )}
      </View>
    </ScrollView>
  );
}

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

  title: { fontFamily: "Anton", fontSize: 30, color: CLOUD, marginBottom: 14, lineHeight: 36 },
  description: { fontFamily: "Inter", fontSize: 15, color: "rgba(250,249,251,0.7)", lineHeight: 25, marginBottom: 24 },

  metaRow: { flexDirection: "row", alignItems: "center", gap: 16, marginBottom: 8, flexWrap: "wrap" },
  metaLabel: { fontFamily: "InterBold", fontSize: 11, letterSpacing: 1.4, color: GRAY, minWidth: 54 },
  chips: { flexDirection: "row", gap: 8, flexWrap: "wrap" },
  chip: { backgroundColor: PANEL, borderWidth: 1, borderColor: BORDER, borderRadius: 8, paddingHorizontal: 12, paddingVertical: 6 },
  chipText: { fontFamily: "InterSemiBold", fontSize: 12, color: "rgba(250,249,251,0.75)" },

  divider: { height: 1, backgroundColor: BORDER, marginVertical: 26 },

  sectionLabel: { fontFamily: "InterBold", fontSize: 11, letterSpacing: 1.4, color: GRAY, marginBottom: 14 },
  sectionLabelSpaced: { marginTop: 28 },

  appRow: { flexDirection: "row", gap: 12, flexWrap: "wrap" },
  appBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    backgroundColor: PANEL,
    borderWidth: 1,
    borderColor: BORDER,
    borderRadius: 10,
    paddingHorizontal: 16,
    paddingVertical: 11,
    _web: { cursor: "pointer" as any },
  },
  appBtnText: { fontFamily: "InterSemiBold", fontSize: 13, color: CLOUD },

  downloadBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    alignSelf: "flex-start",
    backgroundColor: GOLD,
    borderRadius: 10,
    paddingHorizontal: 18,
    paddingVertical: 12,
    _web: { cursor: "pointer" as any },
  },
  downloadText: { fontFamily: "InterBold", fontSize: 13, color: DARK, letterSpacing: 0.5 },

  notFound: { fontFamily: "Inter", fontSize: 15, color: GRAY, marginTop: 20 },
});
