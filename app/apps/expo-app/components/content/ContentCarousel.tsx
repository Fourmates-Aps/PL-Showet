import { card } from "@/theme/dimension/card";
import { spacing } from "@/theme/spacing";
import { View } from "react-native";
import Carousel, { CarouselRenderItem } from "react-native-reanimated-carousel";
import { StyleSheet } from "react-native-unistyles";
import { ContentCard, ContentCardProps } from "./ContentCard";
import { Content } from "./types";
import { Text } from "../text/Text";
import { aspectRatio } from "@/theme/dimension/aspectRatio";
import { ImageProps } from "expo-image";

interface ContentCarouselProps extends Omit<ContentCardProps, "data"> {
  episodes: Content[];
  title: string;
  index: number;
}

export const ContentCarousel = ({ style, size, episodes, title, index }: ContentCarouselProps) => {
  const firstItemPriority: ImageProps["priority"] = index <= 1 ? "high" : "normal";
  const renderContentCard: CarouselRenderItem<Content> = ({ item, index }) => (
    <ContentCard data={item} size={size} style={styles.card} priority={index === 0 ? firstItemPriority : "low"} />
  );
  const width = card[size];
  const height = (width - spacing.card.marginHorizontal) / aspectRatio.episodeCard;

  return (
    <View style={[styles.container, { minHeight: height }, style]}>
      <Text variant="h3" style={styles.heading}>
        {title}
      </Text>

      <Carousel
        data={episodes}
        width={width}
        height={height}
        defaultIndex={0}
        loop={false}
        style={{ paddingBottom: spacing.section.separator, overflow: "visible" }}
        snapEnabled={true}
        pagingEnabled={true}
        renderItem={renderContentCard}
        onConfigurePanGesture={(panGesture) => {
          // Defines a dead zone for horizontal swipes. It ensures a swipe must exceed a
          // threshold in either direction to trigger a carousel scroll. It also allows
          // vertical scrolling, as minor horizontal movements within will be ignored.
          panGesture.activeOffsetX([-10, 10]);
        }}
      />
    </View>
  );
};

const styles = StyleSheet.create((theme) => ({
  container: {
    // marginBottom: theme.spacing.section.separator,
  },
  heading: {
    marginHorizontal: theme.spacing.page.horizontal + theme.spacing.section.paddingHorizontal,
  },
  card: {
    marginLeft: spacing.card.marginHorizontal,
  },
}));
