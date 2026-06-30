import { EpisodeList } from "@/components/collections/EpisodeList";
import { ParallaxScrollView } from "@/components/ParallaxScrollView";
import { Text } from "@/components/text/Text";
import { useCollection, useEpisodesByCollection } from "@/api/content";
import { useExtractedLocalSearchParams } from "@/utils/useRouteId";
import { StyleSheet } from "react-native-unistyles";

export default function Collection() {
  const { image, id, name, description } = useExtractedLocalSearchParams();

  const { data } = useEpisodesByCollection(id, 1);
  const { isLoading } = useCollection(id);

  return (
    <ParallaxScrollView image={image ?? data?.[0].image}>
      <Text variant="h1" align="center">
        {name === "On Tour" ? "PL Showet: On Tour" : name}
      </Text>
      <Text align="center" size={5} style={styles.description}>
        {description}
      </Text>
      <EpisodeList data={data} loading={isLoading} />
    </ParallaxScrollView>
  );
}

const styles = StyleSheet.create((theme) => ({
  content: {
    // height: theme.dimension.core[1000],
    marginTop: theme.spacing.core[200],
  },
  image: {
    width: "100%",
    aspectRatio: 2 / 3,
  },
  background: {
    marginTop: 0,
    marginBottom: 0,
    position: "absolute",
    top: 200,
  },
  description: {
    marginHorizontal: theme.spacing.section.paddingHorizontal,
  },
}));
