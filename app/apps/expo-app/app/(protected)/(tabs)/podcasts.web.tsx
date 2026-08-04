import { useState } from "react";
import { useContent } from "@/api/content";
import { useUserProfile } from "@/api/profile";
import { useMediaPlayer } from "@/components/mediaPlayer/useMediaPlayer";
import { hasVideo, useVideoOverlay } from "@/components/mediaPlayer/videoOverlay/videoOverlay";
import { Collection, Episode, TimelineContent } from "@/types/Content";
import { formatTime } from "@/utils/formatTime";
import { IconLock, IconPlayerPlayFilled } from "@tabler/icons-react-native";
// eslint-disable-next-line no-restricted-imports -- matches sibling web dashboard screens (index.web.tsx) which use RN Text directly.
import { Image, Pressable, ScrollView, Text, useWindowDimensions, View } from "react-native";
import { StyleSheet } from "react-native-unistyles";

const DARK = "#0E0A16";
const PANEL = "#1C1625";
const GOLD = "#F2C94C";
const GRAY = "#9CA3AF";
const CLOUD = "#FAF9FB";
const BORDER = "rgba(255,255,255,0.08)";

// Same item-shape helpers as the home dashboard (index.web.tsx) — duplicated
// rather than shared since each file's TimelineContent handling is tiny.
const isEpisode = (item: TimelineContent): item is Episode => "playback_id" in item && !("episodes" in item);
const isCollection = (item: TimelineContent): item is Collection => "episodes" in item;

const getThumbnail = (item: Episode | Collection): string => {
  if (isCollection(item)) {
    const ep = item.episodes[0];
    if (!ep) return "";
    return (ep.image ?? `https://image.mux.com/${ep.playback_id}/thumbnail.png?time=0`) as string;
  }
  return (item.image ?? `https://image.mux.com/${item.playback_id}/thumbnail.png?time=0`) as string;
};

const getTitle = (item: Episode | Collection): string => (isCollection(item) ? (item.data.name ?? "") : (item.title ?? ""));
const getFormattedDuration = (item: Episode | Collection): string | null => (isCollection(item) ? null : formatTime(item.duration));
const getIsPremium = (item: Episode | Collection): boolean => (isCollection(item) ? item.episodes.some((e) => e.premium) : item.premium);

const getDate = (item: Episode | Collection): string | null => {
  const iso = isCollection(item) ? item.episodes[0]?.created_at : item.created_at;
  if (!iso) return null;
  return new Date(iso).toLocaleDateString("da-DK", { day: "numeric", month: "short", year: "numeric" });
};

const EpisodeCard = ({
  item,
  onPlay,
  isMember,
}: {
  item: Episode | Collection;
  onPlay: (item: Episode | Collection) => void;
  isMember: boolean;
}) => {
  const [hover, setHover] = useState(false);
  const thumb = getThumbnail(item);
  const dur = getFormattedDuration(item);
  const premium = getIsPremium(item);
  const date = getDate(item);
  const locked = premium && !isMember;

  return (
    <Pressable
      style={[styles.card, hover && styles.cardHover]}
      onPress={() => onPlay(item)}
      onHoverIn={() => setHover(true)}
      onHoverOut={() => setHover(false)}
    >
      <View style={styles.cardImageWrap}>
        {!!thumb && <Image source={{ uri: thumb }} style={styles.cardImage} resizeMode="cover" />}
        {premium && (
          <View style={styles.premiumBadge}>
            <Text style={styles.premiumBadgeText}>PREMIUM</Text>
          </View>
        )}
        {locked && (
          <View style={styles.lockBadge}>
            <IconLock size={13} color={GOLD} />
          </View>
        )}
        {!!dur && (
          <View style={styles.durationPill}>
            <Text style={styles.durationPillText}>{dur}</Text>
          </View>
        )}
        <View style={[styles.cardPlay, (hover || locked) && styles.cardPlayHover]}>
          <IconPlayerPlayFilled size={13} color="#0E0A16" />
        </View>
      </View>
      <View style={styles.cardBody}>
        <Text style={styles.cardTitle} numberOfLines={1}>
          {getTitle(item)}
        </Text>
        {!!date && <Text style={styles.cardMeta}>{date}</Text>}
      </View>
    </Pressable>
  );
};

export default function PodcastsPage() {
  const { data: rawItems = [], isLoading } = useContent();
  const { data: profile } = useUserProfile();
  const mediaPlayer = useMediaPlayer();
  const videoOverlay = useVideoOverlay();
  const { width } = useWindowDimensions();
  const isDesktop = width >= 900;

  const isMember = !!profile?.is_member;
  const contentItems = rawItems.filter((item) => isEpisode(item) || isCollection(item)) as (Episode | Collection)[];

  const handlePlay = (item: Episode | Collection) => {
    const episode = isEpisode(item) ? item : item.episodes[0];
    if (!episode) return;
    if (hasVideo(episode)) videoOverlay.openVideo(episode);
    else mediaPlayer.load(episode);
  };

  return (
    <ScrollView style={styles.page} contentContainerStyle={styles.pageContent}>
      <View style={[styles.inner, isDesktop && styles.innerDesktop]}>
        <Text style={styles.breadcrumb}>PROFIL / PODCASTS</Text>
        <Text style={styles.h1}>Podcasts</Text>
        <Text style={styles.subtitle}>Alle afsnit af PL Showet — analyser, transferrygter og snak fra klublivet.</Text>

        {isLoading ? (
          <View style={styles.loadingWrap} />
        ) : (
          <View style={[styles.grid, isDesktop && styles.gridDesktop]}>
            {contentItems.map((item) => {
              const key = isEpisode(item) ? `ep-${item.id}` : `col-${item.data.id}`;
              return <EpisodeCard key={key} item={item} onPlay={handlePlay} isMember={isMember} />;
            })}
          </View>
        )}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  page: {
    flex: 1,
    backgroundColor: DARK,
  },
  pageContent: {
    flexGrow: 1,
    paddingBottom: 80,
  },
  inner: {
    paddingHorizontal: 20,
    paddingTop: 24,
  },
  innerDesktop: {
    _web: {
      maxWidth: 1240,
      marginHorizontal: "auto" as any,
      width: "100%",
      paddingHorizontal: 40,
      paddingTop: 32,
    },
  },
  breadcrumb: {
    fontFamily: "LatoBold",
    fontSize: 11,
    letterSpacing: 1.5,
    color: GOLD,
    marginBottom: 10,
  },
  h1: {
    fontFamily: "GoboldBold",
    fontSize: 32,
    color: CLOUD,
    marginBottom: 10,
  },
  subtitle: {
    fontFamily: "Lato",
    fontSize: 14,
    color: GRAY,
    lineHeight: 22,
    marginBottom: 32,
    maxWidth: 560,
  },
  loadingWrap: {
    height: 200,
  },

  // ── Grid ─────────────────────────────────────────────────
  grid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 16,
  },
  gridDesktop: {
    _web: {
      display: "grid" as any,
      gridTemplateColumns: "repeat(auto-fill, minmax(240px, 1fr))" as any,
      gap: 24,
    },
  },

  // ── Card ─────────────────────────────────────────────────
  card: {
    backgroundColor: PANEL,
    borderRadius: 12,
    overflow: "hidden",
    borderWidth: 1,
    borderColor: "transparent",
    _web: {
      cursor: "pointer" as any,
      transition: "border-color 0.2s ease" as any,
    },
  },
  cardHover: {
    borderColor: GOLD,
  },
  cardImageWrap: {
    position: "relative",
    overflow: "hidden",
    _web: { aspectRatio: "16/10" as any },
    height: 150,
  },
  cardImage: {
    width: "100%",
    height: "100%",
  },
  premiumBadge: {
    position: "absolute",
    top: 10,
    left: 10,
    backgroundColor: GOLD,
    paddingHorizontal: 7,
    paddingVertical: 3,
    borderRadius: 4,
  },
  premiumBadgeText: {
    fontFamily: "LatoBold",
    fontSize: 8,
    color: DARK,
    letterSpacing: 1,
  },
  lockBadge: {
    position: "absolute",
    top: 10,
    right: 10,
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: "rgba(14,10,22,0.85)",
    borderWidth: 1,
    borderColor: "rgba(242,201,76,0.4)",
    alignItems: "center",
    justifyContent: "center",
  },
  durationPill: {
    position: "absolute",
    bottom: 10,
    right: 10,
    backgroundColor: "rgba(0,0,0,0.7)",
    paddingHorizontal: 7,
    paddingVertical: 3,
    borderRadius: 4,
  },
  durationPillText: {
    fontFamily: "LatoBold",
    fontSize: 10,
    color: CLOUD,
  },
  cardPlay: {
    position: "absolute",
    bottom: 10,
    left: 10,
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: CLOUD,
    alignItems: "center",
    justifyContent: "center",
    opacity: 0,
    _web: { transition: "opacity 0.2s ease, transform 0.2s ease" as any },
  },
  cardPlayHover: {
    opacity: 1,
    _web: { transform: "scale(1.1)" as any },
  },
  cardBody: {
    padding: 16,
  },
  cardTitle: {
    fontFamily: "LatoBold",
    fontSize: 15,
    color: CLOUD,
  },
  cardMeta: {
    fontFamily: "Lato",
    fontSize: 11,
    color: GRAY,
    marginTop: 4,
  },
});
