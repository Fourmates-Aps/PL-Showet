import { Text } from "@/components/text/Text";
import { dimension } from "@/theme/dimension";
import { spacing } from "@/theme/spacing";
import { track } from "@/tracking";
import { Collection } from "@/types/Content";
import { router } from "expo-router";
import { StyleProp, View, ViewStyle } from "react-native";
import { StyleSheet } from "react-native-unistyles";
import { Button } from "../Button";
import { Card, CardProps } from "../Card";
import { HighlightContainer } from "../HighlightContainer";

interface CollectionProps extends Collection, Pick<CardProps, "priority"> {
  style?: StyleProp<ViewStyle>;
  children?: React.ReactNode;
}

const width = dimension.page.width - spacing.page.horizontal * 2;

export const FeaturedCollection = ({ style, children, data, priority }: CollectionProps) => {
  const handlePress = () => {
    track("CONTENT_COLLECTION_VIEW", data);

    router.push(`/collection?id=${data.id}&image=${data.image}&name=${data.name}&description=${data.description}`);
  };

  return (
    <View style={[styles.container, style]}>
      <Card
        image={{ uri: data.image ?? "https://plshowet.dk/images/app/fallback-cover.png" }}
        onPress={handlePress}
        style={styles.card}
        width={width}
        gradient={false}
        blurhash={data.blurhash}
        priority={priority}
      />

      <HighlightContainer>
        <View style={styles.text}>
          <Text variant="h1" align="center">
            {data.name === "On Tour" ? "PL Showet: " : ""}
            {data.name}
          </Text>
          <Text align="center" size={5}>
            {data.description}
          </Text>
          <Button
            variant="secondary"
            onPress={handlePress}
            style={styles.button}
            iconProps={{ name: "PlayerPlay", variant: "filled", size: "xs" }}
          >
            Se {data.name}
          </Button>
        </View>
      </HighlightContainer>

      {children}
    </View>
  );
};

const styles = StyleSheet.create((theme) => ({
  container: {
    alignItems: "center",
    overflow: "hidden",
    backgroundColor: theme.color.background.primary,
  },
  image: {},
  card: {
    aspectRatio: theme.dimension.aspectRatio.episodeCard,
    zIndex: 2,
    position: "relative",
  },
  text: {
    // marginTop: theme.spacing.section.paddingTop,
    paddingBottom: theme.spacing.section.separator,
    paddingHorizontal: spacing.page.horizontal,
    backgroundColor: theme.color.background.secondary,
  },
  button: {
    marginTop: theme.spacing.section.separator,
  },
}));
