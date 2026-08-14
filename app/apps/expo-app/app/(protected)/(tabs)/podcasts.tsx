import { Image, Pressable, View } from "react-native";
import { StyleSheet } from "react-native-unistyles";
import { IconCrown, IconLock, IconPlayerPlayFilled } from "@tabler/icons-react-native";
import { useContent } from "@/api/content";
import { useUserProfile } from "@/api/profile";
import { useIsMember } from "@/utils/useUserProfile";
import { useMediaPlayer } from "@/components/mediaPlayer/useMediaPlayer";
import { hasVideo, useVideoOverlay } from "@/components/mediaPlayer/videoOverlay/videoOverlay";
import { Content } from "@/components/Content";
import { Screen } from "@/components/Screen";
import { Text } from "@/components/text/Text";
import { Collection, Episode, TimelineContent } from "@/types/Content";
import { formatTime } from "@/utils/formatTime";
import { isWeb } from "@/utils/isIOS";

const GOLD = "#D0AE55";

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

const EpisodeRow = ({
  item,
  onPress,
  isMember,
}: {
  item: Episode | Collection;
  onPress: (item: Episode | Collection) => void;
  isMember: boolean;
}) => {
  const thumb = getThumbnail(item);
  const dur = getFormattedDuration(item);
  const premium = getIsPremium(item);
  const locked = premium && !isMember;

  return (
    <Pressable style={styles.row} onPress={() => onPress(item)}>
      <View style={styles.thumbWrap}>
        {!!thumb && <Image source={{ uri: thumb }} style={styles.thumb} resizeMode="cover" />}
        {locked && (
          <View style={styles.lockBadge}>
            <IconLock size={12} color={GOLD} />
          </View>
        )}
      </View>
      <View style={styles.rowBody}>
        <Text variant="body" style={styles.rowTitle} numberOfLines={2}>
          {getTitle(item)}
        </Text>
        <View style={styles.rowMeta}>
          {!!dur && (
            <Text variant="body" color="secondary" style={styles.rowMetaText}>
              {dur}
            </Text>
          )}
          {premium && (
            <View style={styles.premiumChip}>
              <IconCrown size={11} color="#0E0A16" />
              <Text variant="body" style={styles.premiumChipText}>
                Medlemsindhold
              </Text>
            </View>
          )}
        </View>
      </View>
      <View style={styles.playBtn}>
        <IconPlayerPlayFilled size={14} color={GOLD} />
      </View>
    </Pressable>
  );
};

export default function PodcastsScreen() {
  const { data: rawItems = [] } = useContent();
  const { data: profile } = useUserProfile();
  const mediaPlayer = useMediaPlayer();
  const videoOverlay = useVideoOverlay();

  const isMember = useIsMember();
  const contentItems = rawItems.filter((item) => isEpisode(item) || isCollection(item)) as (Episode | Collection)[];

  const handlePlay = (item: Episode | Collection) => {
    const episode = isEpisode(item) ? item : item.episodes[0];
    if (!episode) return;
    if (isWeb && hasVideo(episode)) return videoOverlay.openVideo(episode);
    /* Queue the rest of the feed so playback continues after this episode. */
    const queue = contentItems.flatMap((it) => (isEpisode(it) ? [it] : it.episodes));
    mediaPlayer.load(episode, { queue });
  };

  return (
    <Screen variant="bare">
      <Content>
        <Text variant="h2">Podcasts</Text>
        <Text variant="body" color="secondary">
          Alle afsnit af PL Showet — analyser, transferrygter og snak fra klublivet.
        </Text>

        <View style={styles.list}>
          {contentItems.map((item) => {
            const key = isEpisode(item) ? `ep-${item.id}` : `col-${item.data.id}`;
            return <EpisodeRow key={key} item={item} onPress={handlePlay} isMember={isMember} />;
          })}
        </View>
      </Content>
    </Screen>
  );
}

const styles = StyleSheet.create({
  list: {
    gap: 12,
    marginTop: 24,
    marginBottom: 24,
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    backgroundColor: "#1C1625",
    borderRadius: 14,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.08)",
    padding: 10,
  },
  thumbWrap: {
    width: 64,
    height: 64,
    borderRadius: 10,
    overflow: "hidden",
    backgroundColor: "#12001a",
  },
  thumb: {
    width: "100%",
    height: "100%",
  },
  lockBadge: {
    position: "absolute",
    top: 4,
    right: 4,
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: "rgba(14,10,22,0.85)",
    alignItems: "center",
    justifyContent: "center",
  },
  rowBody: {
    flex: 1,
    gap: 4,
  },
  rowTitle: {
    fontWeight: "700",
  },
  rowMeta: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  rowMetaText: {
    fontSize: 12,
  },
  premiumChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 999,
    backgroundColor: GOLD,
  },
  premiumChipText: {
    fontSize: 10,
    color: "#0E0A16",
    fontWeight: "700",
  },
  playBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "rgba(208,174,85,0.12)",
  },
});
