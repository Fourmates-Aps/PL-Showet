import { card, CardSize } from "@/theme/dimension/card";
import { spacing } from "@/theme/spacing";
import { ViewStyle } from "react-native";
import { StyleSheet } from "react-native-unistyles";
import { Card, CardProps } from "../Card";
import { useMediaPlayer } from "../mediaPlayer/useMediaPlayer";
import { MembersIcon } from "../MembersIcon";
import { Pill } from "../Pill";
import { Row } from "../Row";
import { Text } from "../text/Text";
import { Content } from "./types";
import { useIsMember } from "@/utils/useUserProfile";
import { episodeImage } from "@/utils/muxImage";

export interface ContentCardProps extends Pick<CardProps, "priority"> {
  style?: ViewStyle;
  data: Content;
  size: CardSize;
}

export function ContentCard({ data, size, style, priority }: ContentCardProps) {
  const mediaPlayer = useMediaPlayer();
  const isMember = useIsMember();

  const { playback_id, episode, image, title, tag } = data;

  const handlePlay = async () => {
    mediaPlayer.load(data);
  };

  const handlePress = () => {
    handlePlay();
  };

  const uri = episodeImage(data, { gif: true, width: 320, start: 5 });

  return (
    <Card
      scale={1}
      image={{ uri }}
      onPress={handlePress}
      containerStyle={style}
      width={card[size] - spacing.card.marginHorizontal}
      blurhash={data.blurhash}
      priority={priority}
    >
      <Row style={styles.pillContainer}>
        {size === "large" && !!episode && !tag && <Pill>{`Episode ${episode}`}</Pill>}
        {size === "large" && !!tag && <Pill>{tag}</Pill>}
        {data.premium && !isMember && <MembersIcon />}
      </Row>

      {size === "large" && (
        <Text
          variant="h3"
          style={[styles.textContainer, styles.textContainerLarge, styles.text]}
          numberOfLines={2}
          ellipsizeMode="tail"
          size={6}
        >
          {title}
        </Text>
      )}

      {size === "small" && (
        <Text style={[styles.textContainer, styles.textContainerSmall]} numberOfLines={2} size={4} variant="bold">
          {title}
        </Text>
      )}
    </Card>
  );
}

const styles = StyleSheet.create((theme) => ({
  textContainer: {
    ...StyleSheet.absoluteFillObject,
    top: "auto",
    marginBottom: 0,
  },
  textContainerLarge: {
    paddingHorizontal: theme.spacing.card.padding * 2,
    paddingBottom: theme.spacing.card.padding * 2,
  },
  textContainerSmall: {
    paddingHorizontal: theme.spacing.card.padding,
    paddingBottom: theme.spacing.card.padding,
  },
  text: {
    // fontSize: 22,
    // lineHeight: 36,
    // position: "absolute",
  },
  pillContainer: {
    position: "absolute",
    top: theme.spacing.card.padding,
    left: 0,
    right: theme.spacing.card.padding,
    justifyContent: "flex-end",
    alignItems: "flex-start",
    gap: theme.spacing.card.padding,
  },
  image: StyleSheet.absoluteFillObject,
}));
