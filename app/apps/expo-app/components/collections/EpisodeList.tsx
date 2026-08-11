import { dimension } from "@/theme/dimension";
import { motion } from "@/theme/motion";
import { Episode } from "@/types/Content";
import { formatDate } from "@/utils/formatDate";
import { prettyFormatTime } from "@/utils/formatTime";
import { isWeb } from "@/utils/isIOS";
import { useIsMember } from "@/utils/useUserProfile";
import { wait } from "@/utils/wait";
import { router } from "expo-router";
import { useEffect, useState } from "react";
import { ActivityIndicator, Pressable, StyleProp, View, ViewStyle } from "react-native";
import Animated, { useAnimatedStyle, useSharedValue, withDelay, withTiming } from "react-native-reanimated";
import { StyleSheet } from "react-native-unistyles";
import { Content } from "../content/types";
import { Icon } from "../icon/Icon";
import { useMediaPlayer } from "../mediaPlayer/useMediaPlayer";
import { hasVideo, useVideoOverlay } from "../mediaPlayer/videoOverlay/videoOverlay";
import { Text } from "../text/Text";
import { MembersIcon } from "../MembersIcon";

interface EpisodeListProps {
  style?: StyleProp<ViewStyle>;
  data?: Content[];
  loading?: boolean;
}

interface EpisodeRowProps {
  episode: Content;
  userIsMember: boolean;
  onPress: (episode: Content) => void;
}

const EpisodeRow = ({ episode, userIsMember, onPress }: EpisodeRowProps) => {
  const [hovered, setHovered] = useState(false);

  const isPublished = episode.published;
  const isPremium = episode.premium;
  const isAvailableToPlay = !isPremium || userIsMember;
  const isVideo = hasVideo(episode);
  const showHover = hovered && isPublished;

  return (
    <Pressable
      onPress={() => onPress(episode)}
      onHoverIn={() => setHovered(true)}
      onHoverOut={() => setHovered(false)}
      disabled={!isPublished}
      accessibilityRole="button"
      style={[styles.row, showHover && styles.rowHovered, !isPublished && styles.rowUnpublished]}
    >
      <Text style={styles.index} color="tertiary">
        {String(episode.episode).padStart(2, "0")}
      </Text>

      <View style={styles.content}>
        <Text style={styles.title} color="primary" numberOfLines={2}>
          {episode.title}
        </Text>

        <View style={styles.meta}>
          <Text style={styles.metaText} color="tertiary">
            {isPublished ? prettyFormatTime(episode.duration) : `Udkommer ${formatDate(episode.created_at)}`}
          </Text>

          {isPublished && (
            <>
              <View style={styles.dot} />
              <Text style={styles.badgeText} color="secondary">
                {isVideo ? "Video" : "Lyd"}
              </Text>
            </>
          )}

          {isPremium && (
            <View style={styles.premiumChip}>
              <Text style={styles.premiumText} color="secondary">
                Medlemsindhold
              </Text>
            </View>
          )}
        </View>
      </View>

      {isPublished && !isAvailableToPlay && <MembersIcon />}

      {isPublished && isAvailableToPlay && (
        <View style={[styles.play, showHover && styles.playHovered]}>
          <Icon name="PlayerPlay" size="xs" color={showHover ? "onAccent" : "secondary"} variant="filled" />
        </View>
      )}
    </Pressable>
  );
};

export const EpisodeList = ({ style, data, loading }: EpisodeListProps) => {
  const mediaPlayer = useMediaPlayer();
  const videoOverlay = useVideoOverlay();
  const animatedOpacity = useSharedValue(1);
  const animatedStyle = useAnimatedStyle(() => ({
    opacity: animatedOpacity.value,
    transform: [{ translateY: (1 - animatedOpacity.value) * dimension.core[150] }],
  }));

  const userIsMember = useIsMember();

  const handlePress = async (episode: Content) => {
    if (!episode.published) return;

    router.back();

    await wait(500);

    // On web, video episodes open the full player; audio (and all of native) keeps the docked bar.
    if (isWeb && hasVideo(episode)) videoOverlay.openVideo(episode as unknown as Episode);
    else mediaPlayer.load(episode);
  };

  const shouldDisplay = data && data.length > 0;

  useEffect(() => {
    if (!shouldDisplay) {
      animatedOpacity.value = 0;
      return;
    }

    animatedOpacity.value = withDelay(
      motion.duration.elevatedSection.delay,
      withTiming(shouldDisplay ? 1 : 0, { duration: motion.duration.elevatedSection.reveal, easing: motion.easing.elevatedSection.reveal }),
    );
  }, [shouldDisplay]);

  if (loading || !data) return <ActivityIndicator size="large" style={styles.loading} />;

  return (
    <Animated.View style={[styles.container, style, animatedStyle]}>
      {data?.map((episode) => (
        <EpisodeRow
          key={`${episode.collection}-${episode.season}-${episode.episode}`}
          episode={episode}
          userIsMember={userIsMember}
          onPress={handlePress}
        />
      ))}
    </Animated.View>
  );
};

const styles = StyleSheet.create((theme) => ({
  container: {
    width: "100%",
    gap: theme.spacing.core[50],
    marginTop: theme.spacing.core[100],
    marginBottom: theme.spacing.core[400],
  },
  loading: {
    marginTop: theme.spacing.core[100],
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: theme.spacing.core[100],
    minHeight: theme.dimension.core[400],
    paddingVertical: theme.spacing.core[75],
    paddingHorizontal: theme.spacing.core[100],
    borderRadius: 14,
    borderWidth: 1,
    borderColor: "rgba(246,236,249,0.08)",
    backgroundColor: "rgba(255,255,255,0.04)",

    _web: {
      cursor: "pointer",
      transition: "background-color 160ms, border-color 160ms",
    },
  },
  rowHovered: {
    borderColor: theme.color.foreground.secondary,
    backgroundColor: "rgba(255,255,255,0.07)",
  },
  rowUnpublished: {
    opacity: 0.55,
  },
  index: {
    width: theme.dimension.core[150],
    fontFamily: theme.font.family.InterSemiBold,
    fontSize: theme.font.size[4],
    textAlign: "center",
    fontVariant: ["tabular-nums"],
  },
  content: {
    flex: 1,
    gap: theme.spacing.core[25],
  },
  title: {
    fontFamily: theme.font.family.InterSemiBold,
    fontSize: theme.font.size[4],
    letterSpacing: 0.2,
  },
  meta: {
    flexDirection: "row",
    alignItems: "center",
    gap: theme.spacing.core[50],
    marginTop: 2,
  },
  metaText: {
    fontFamily: theme.font.family.Inter,
    fontSize: theme.font.size[3],
  },
  dot: {
    width: 3,
    height: 3,
    borderRadius: 2,
    backgroundColor: theme.color.foreground.tertiary,
    opacity: 0.6,
  },
  badgeText: {
    fontFamily: theme.font.family.InterSemiBold,
    fontSize: 11,
    letterSpacing: 0.8,
    textTransform: "uppercase",
  },
  premiumChip: {
    paddingHorizontal: theme.spacing.core[50],
    paddingVertical: 2,
    borderRadius: theme.dimension.borderRadius.round,
    backgroundColor: "rgba(238,204,68,0.14)",
  },
  premiumText: {
    fontFamily: theme.font.family.InterSemiBold,
    fontSize: 10,
    letterSpacing: 0.8,
    textTransform: "uppercase",
  },
  play: {
    width: 40,
    height: 40,
    borderRadius: 20,
    borderWidth: 1.5,
    borderColor: theme.color.foreground.secondary,
    alignItems: "center",
    justifyContent: "center",

    _web: {
      transition: "background-color 160ms",
    },
  },
  playHovered: {
    backgroundColor: theme.color.foreground.secondary,
  },
}));
