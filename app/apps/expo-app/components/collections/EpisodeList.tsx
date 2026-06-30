import { dimension } from "@/theme/dimension";
import { motion } from "@/theme/motion";
import { formatDate } from "@/utils/formatDate";
import { prettyFormatTime } from "@/utils/formatTime";
import { wait } from "@/utils/wait";
import { router } from "expo-router";
import { useEffect } from "react";
import { ActivityIndicator, StyleProp, TouchableOpacity, View, ViewStyle } from "react-native";
import Animated, { useAnimatedStyle, useSharedValue, withDelay, withTiming } from "react-native-reanimated";
import { StyleSheet } from "react-native-unistyles";
import { Content } from "../content/types";
import { Icon } from "../icon/Icon";
import { useMediaPlayer } from "../mediaPlayer/useMediaPlayer";
import { Text } from "../text/Text";
import { MembersIcon } from "../MembersIcon";

interface EpisodeListProps {
  style?: StyleProp<ViewStyle>;
  data?: Content[];
  loading?: boolean;
}

export const EpisodeList = ({ style, data, loading }: EpisodeListProps) => {
  const mediaPlayer = useMediaPlayer();
  const animatedOpacity = useSharedValue(1);
  const animatedStyle = useAnimatedStyle(() => ({
    opacity: animatedOpacity.value,
    transform: [{ translateY: (1 - animatedOpacity.value) * dimension.core[150] }],
  }));

  const userIsMember = true;

  const handlePress = async (episode: Content) => {
    if (!episode.published) return;

    router.back();

    await wait(500);

    mediaPlayer.load(episode);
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
      {data?.map((episode) => {
        const isPublished = episode.published;
        const isPremium = episode.premium;

        const isAvailableToPlay = !isPremium || userIsMember;

        return (
          <View style={styles.episode} key={`${episode.collection}-${episode.season}-${episode.episode}`}>
            <TouchableOpacity
              activeOpacity={isPublished ? 0.6 : 0.5}
              style={[styles.row, { opacity: isPublished ? 1 : 0.5 }]}
              onPress={() => handlePress(episode)}
            >
              <Text style={styles.episodeNumber} size={4} color="onElevated">
                {episode.episode}
              </Text>

              <View style={styles.content}>
                <Text variant="bold" numberOfLines={1} color="onElevated">
                  {episode.title}
                </Text>

                <Text color="onElevated" numberOfLines={1}>
                  {isPublished ? prettyFormatTime(episode.duration) : `Udkommer ${formatDate(episode.created_at)}`}
                </Text>
              </View>

              {isPublished && !isAvailableToPlay && <MembersIcon />}

              {isPublished && isAvailableToPlay && <Icon name="PlayerPlay" size="xs" color="onElevated" variant="filled" />}
            </TouchableOpacity>
          </View>
        );
      })}
    </Animated.View>
  );
};

const styles = StyleSheet.create((theme) => ({
  container: {
    backgroundColor: theme.color.background.highlighted,
    borderRadius: theme.dimension.borderRadius.large,
    width: "100%",
    gap: 1,
    overflow: "hidden",
    marginTop: theme.spacing.core[100],
    marginBottom: theme.spacing.core[400],
  },
  loading: {
    marginTop: theme.spacing.core[100],
  },
  episode: {
    backgroundColor: theme.color.background.elevated,
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    height: theme.dimension.core[400],
    paddingHorizontal: theme.spacing.core[100],
    flex: 1,
  },
  content: {
    gap: theme.spacing.core[25],
    flex: 1,
  },
  episodeNumber: {
    width: theme.dimension.core[150],
  },
}));
